import os
from pathlib import Path

from django.conf import settings
from django.db import transaction
from django.http import FileResponse
from django.shortcuts import get_object_or_404
from rest_framework import permissions
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.pagination import PageNumberPagination
from rest_framework.parsers import FormParser, MultiPartParser
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from rest_framework.response import Response
from rest_framework.views import APIView

from applications.models import Application
from common.permissions import IsActiveAccount, OFFICER_ROLES, can_manage_department, visible_applications
from common.schema import DocumentUploadInputSerializer, DocumentVerificationInputSerializer, paginated_response
from common.services import notify_user, write_audit
from .models import Document
from .serializers import DocumentSerializer

ALLOWED_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png"}


def readable_document(request, pk):
    document = get_object_or_404(
        Document.objects.select_related("application__department", "application__citizen"),
        pk=pk,
    )
    if not visible_applications(request.user, Application.objects.filter(pk=document.application_id)).exists():
        raise PermissionDenied("You may not access this document.")
    return document


class DocumentListCreateView(APIView):
    permission_classes = [IsActiveAccount]
    parser_classes = [MultiPartParser, FormParser]

    @extend_schema(responses=paginated_response("DocumentPage", DocumentSerializer))
    def get(self, request):
        queryset = Document.objects.filter(application__in=visible_applications(
            request.user, Application.objects.all()
        )).select_related("application")
        app_id = request.query_params.get("application")
        if app_id:
            queryset = queryset.filter(application_id=app_id)
        paginator = PageNumberPagination()
        page = paginator.paginate_queryset(queryset, request, view=self)
        serializer = DocumentSerializer(page, many=True, context={"request": request})
        return paginator.get_paginated_response(serializer.data)

    @extend_schema(request=DocumentUploadInputSerializer, responses=DocumentSerializer)
    @transaction.atomic
    def post(self, request):
        application = get_object_or_404(
            Application.objects.select_for_update().select_related("service"),
            pk=request.data.get("application"),
        )
        if application.citizen_id != request.user.id:
            raise PermissionDenied("Only the applicant may upload application documents.")
        if application.status not in {Application.Status.DRAFT, Application.Status.CORRECTION}:
            raise ValidationError({"application": "Documents can only be uploaded to a draft or correction request."})
        field_key = str(request.data.get("field_key", "")).strip()
        field = application.service.form_fields.filter(key=field_key, field_type="document").first()
        if not field:
            raise ValidationError({"field_key": "This service does not accept a document for that field."})
        uploaded = request.FILES.get("file")
        if not uploaded:
            raise ValidationError({"file": "A file is required."})
        if uploaded.size > settings.FILE_UPLOAD_MAX_MEMORY_SIZE:
            raise ValidationError({"file": "File exceeds the configured upload limit."})
        extension = Path(uploaded.name).suffix.lower()
        if extension not in ALLOWED_EXTENSIONS:
            raise ValidationError({"file": "Only PDF, JPEG and PNG documents are accepted."})
        head = uploaded.read(8)
        uploaded.seek(0)
        valid_signature = (
            extension == ".pdf" and head.startswith(b"%PDF-")
            or extension in {".jpg", ".jpeg"} and head.startswith(b"\xff\xd8\xff")
            or extension == ".png" and head.startswith(b"\x89PNG\r\n\x1a\n")
        )
        if not valid_signature:
            raise ValidationError({"file": "File contents do not match the selected document type."})
        latest = Document.objects.filter(application=application, field_key=field_key).order_by("-version").first()
        document = Document.objects.create(
            application=application, field_key=field_key, original_name=os.path.basename(uploaded.name)[:255],
            file=uploaded, version=(latest.version + 1 if latest else 1), uploaded_by=request.user,
        )
        write_audit(request.user, "document.uploaded", document, request=request,
                    metadata={"application": application.reference, "version": document.version})
        return Response(DocumentSerializer(document, context={"request": request}).data, status=201)


class DocumentDownloadView(APIView):
    permission_classes = [IsActiveAccount]

    @extend_schema(responses=OpenApiTypes.BINARY)
    def get(self, request, pk):
        document = readable_document(request, pk)
        try:
            stream = document.file.open("rb")
        except (FileNotFoundError, OSError):
            raise ValidationError({"file": "The stored document is unavailable."})
        response = FileResponse(stream, as_attachment=True, filename=document.original_name)
        response["Cache-Control"] = "private, no-store"
        response["X-Content-Type-Options"] = "nosniff"
        write_audit(request.user, "document.downloaded", document, request=request)
        return response


class DocumentVerificationView(APIView):
    permission_classes = [IsActiveAccount]

    @extend_schema(request=DocumentVerificationInputSerializer, responses=DocumentSerializer)
    @transaction.atomic
    def post(self, request, pk):
        document = readable_document(request, pk)
        application = Application.objects.select_for_update().get(pk=document.application_id)
        if request.user.role not in OFFICER_ROLES or not can_manage_department(request.user, document.application.department):
            raise PermissionDenied("You may not verify documents for this department.")
        if application.status not in {
            Application.Status.SUBMITTED, Application.Status.ASSIGNED, Application.Status.UNDER_REVIEW,
            Application.Status.CORRECTION, Application.Status.RESUBMITTED,
        }:
            raise ValidationError({"application": "Documents can only be verified while an application is active."})
        decision = request.data.get("status")
        if decision not in {Document.Verification.VERIFIED, Document.Verification.REJECTED,
                            Document.Verification.CORRECTION}:
            raise ValidationError({"status": "Choose verified, rejected or correction."})
        document.verification_status = decision
        document.verification_note = str(request.data.get("note", "")).strip()
        document.verified_by = request.user
        from django.utils import timezone
        document.verified_at = timezone.now()
        document.save(update_fields=["verification_status", "verification_note", "verified_by", "verified_at"])
        write_audit(request.user, "document.verified", document, request=request, metadata={"status": decision})
        if decision in {Document.Verification.REJECTED, Document.Verification.CORRECTION}:
            notify_user(document.application.citizen, "A document needs attention",
                        document.verification_note or "Please review the document and upload a corrected version.",
                        "document", document)
        return Response(DocumentSerializer(document, context={"request": request}).data)
