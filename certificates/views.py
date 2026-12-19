from io import BytesIO

import qrcode
from django.core.exceptions import ValidationError as DjangoValidationError
from django.http import FileResponse
from django.shortcuts import get_object_or_404
from django.urls import reverse
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema

from applications.models import Application
from common.permissions import IsActiveAccount, OFFICER_ROLES, can_manage_department, visible_applications
from common.services import write_audit
from common.schema import CertificateIssueOutputSerializer, CertificateVerificationOutputSerializer
from .models import Certificate
from .services import issue_demo_certificate

DISCLAIMER = "DEMO DOCUMENT – NOT A LEGALLY VALID GOVERNMENT CERTIFICATE"


class IssueCertificateView(APIView):
    permission_classes = [IsActiveAccount]

    @extend_schema(request=None, responses=CertificateIssueOutputSerializer)
    def post(self, request, application_id):
        application = get_object_or_404(
            visible_applications(request.user, Application.objects.select_related("department")),
            pk=application_id,
        )
        if request.user.role not in OFFICER_ROLES or not can_manage_department(request.user, application.department):
            raise PermissionDenied("You may not issue certificates for this department.")
        try:
            existed = Certificate.objects.filter(application=application).exists()
            certificate = issue_demo_certificate(application.pk, request.user, request=request)
        except DjangoValidationError as exc:
            raise ValidationError(exc.message_dict if hasattr(exc, "message_dict") else exc.messages)
        return Response({
            "id": certificate.id, "serial_number": certificate.serial_number,
            "download": request.build_absolute_uri(reverse("certificate-download", args=[certificate.pk])),
            "demo": True,
        }, status=200 if existed else 201)


class CertificateDownloadView(APIView):
    permission_classes = [IsActiveAccount]

    @extend_schema(responses=OpenApiTypes.BINARY)
    def get(self, request, pk):
        certificate = get_object_or_404(
            Certificate.objects.select_related("application__citizen", "application__service",
                                               "application__department"),
            pk=pk,
        )
        app = certificate.application
        if not visible_applications(request.user, Application.objects.filter(pk=app.pk)).exists():
            raise PermissionDenied("You may not access this certificate.")
        output = BytesIO()
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.styles import getSampleStyleSheet
        from reportlab.lib.units import mm
        from reportlab.platypus import Image, Paragraph, SimpleDocTemplate, Spacer
        from xml.sax.saxutils import escape

        doc = SimpleDocTemplate(output, pagesize=A4, title=DISCLAIMER)
        styles = getSampleStyleSheet()
        verify_url = request.build_absolute_uri(reverse("certificate-verify", args=[certificate.verification_token]))
        qr = qrcode.make(verify_url)
        qr_buffer = BytesIO()
        qr.save(qr_buffer, format="PNG")
        qr_buffer.seek(0)
        story = [
            Paragraph(DISCLAIMER, styles["Title"]),
            Spacer(1, 12 * mm),
            Paragraph("Smart e-District demo certificate", styles["Heading1"]),
            Paragraph(f"Service: {escape(app.service.name)}", styles["BodyText"]),
            Paragraph(f"Reference: {escape(app.reference)}", styles["BodyText"]),
            Paragraph(f"Serial: {escape(certificate.serial_number)}", styles["BodyText"]),
            Paragraph(f"Issued: {certificate.issued_at:%Y-%m-%d %H:%M} UTC", styles["BodyText"]),
            Spacer(1, 8 * mm),
            Image(qr_buffer, width=35 * mm, height=35 * mm),
            Spacer(1, 4 * mm),
            Paragraph(DISCLAIMER, styles["Heading2"]),
        ]
        doc.build(story)
        output.seek(0)
        response = FileResponse(output, as_attachment=True, filename=f"{certificate.serial_number}.pdf",
                                content_type="application/pdf")
        response["Cache-Control"] = "private, no-store"
        response["X-Content-Type-Options"] = "nosniff"
        write_audit(request.user, "certificate.downloaded", certificate, request=request)
        return response


class PublicCertificateVerifyView(APIView):
    authentication_classes = []
    permission_classes = []

    @extend_schema(responses=CertificateVerificationOutputSerializer)
    def get(self, request, token):
        certificate = Certificate.objects.select_related("application__service").filter(
            verification_token=token
        ).first()
        if certificate is None:
            return Response({"valid": False}, status=404)
        return Response({
            "valid": True,
            "demo": True,
            "disclaimer": DISCLAIMER,
            "serial_number": certificate.serial_number,
            "service": certificate.application.service.name,
            "reference": certificate.application.reference,
            "issued_at": certificate.issued_at,
        })
