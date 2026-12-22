from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.views import APIView
from drf_spectacular.utils import extend_schema, extend_schema_view

from accounts.models import User
from catalog.models import Service
from common.permissions import IsActiveAccount, IsStaffRole, OFFICER_ROLES, can_manage_department, visible_applications
from common.services import write_audit
from common.schema import DraftCreateInputSerializer, OfficerActionInputSerializer, paginated_response
from documents.models import Document
from .models import Application, ApplicationEvent
from .serializers import ApplicationEventSerializer, ApplicationSerializer
from .services import assign_application, transition_application, validate_form_data


def get_visible_application(request, pk, lock=False):
    base = Application.objects.select_related(
        "service", "department", "district", "citizen", "assigned_to", "certificate"
    )
    if lock:
        base = base.select_for_update()
    queryset = visible_applications(
        request.user, base
    )
    return get_object_or_404(queryset, pk=pk)


class ApplicationListView(generics.ListAPIView):
    serializer_class = ApplicationSerializer
    permission_classes = [IsActiveAccount]
    search_fields = ["reference", "service__name", "citizen__email"]
    filterset_fields = ["status", "service", "district", "department"]
    ordering_fields = ["created_at", "submitted_at", "due_at", "status"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Application.objects.none()
        return visible_applications(
            self.request.user,
            Application.objects.select_related(
                "service", "department", "district", "citizen", "assigned_to", "certificate"
            ),
        )


@extend_schema_view(get=extend_schema(operation_id="application_history_index"))
class ApplicationHistoryListView(ApplicationListView):
    pass


class DraftListCreateView(APIView):
    permission_classes = [IsActiveAccount]

    @extend_schema(responses=paginated_response("DraftApplicationPage", ApplicationSerializer))
    def get(self, request):
        queryset = Application.objects.filter(citizen=request.user, status=Application.Status.DRAFT).select_related(
            "service", "department", "district"
        )
        paginator = PageNumberPagination()
        page = paginator.paginate_queryset(queryset, request, view=self)
        return paginator.get_paginated_response(ApplicationSerializer(page, many=True).data)

    @extend_schema(request=DraftCreateInputSerializer, responses=ApplicationSerializer)
    @transaction.atomic
    def post(self, request):
        service = get_object_or_404(Service.objects.select_related("department"), pk=request.data.get("service_id"),
                                    is_active=True)
        if not request.user.district_id:
            raise ValidationError({"district": "Set a district on your profile before applying."})
        if service.districts.exists() and not service.districts.filter(pk=request.user.district_id).exists():
            raise ValidationError({"service": "This service is not available in your district."})
        data = request.data.get("form_data", {})
        try:
            validate_form_data(service, data, require_all=False)
        except DjangoValidationError as exc:
            raise ValidationError(exc.message_dict if hasattr(exc, "message_dict") else exc.messages)
        application = Application.objects.create(
            citizen=request.user, service=service, district=request.user.district,
            department=service.department, form_data=data,
            lgd_district_code=request.user.district.lgd_code or "",
            lgd_state_code=request.user.district.state.lgd_code if request.user.district.state_id else "",
        )
        ApplicationEvent.objects.create(application=application, actor=request.user, to_status=application.status,
                                        action="draft_created")
        write_audit(request.user, "application.draft_created", application, request=request)
        return Response(ApplicationSerializer(application).data, status=status.HTTP_201_CREATED)


class ApplicationDetailView(APIView):
    permission_classes = [IsActiveAccount]

    @extend_schema(responses=ApplicationSerializer)
    def get(self, request, pk):
        application = get_visible_application(request, pk)
        return Response(ApplicationSerializer(application).data)

    @extend_schema(request=ApplicationSerializer, responses=ApplicationSerializer)
    @transaction.atomic
    def patch(self, request, pk):
        application = get_visible_application(request, pk, lock=True)
        if application.citizen_id != request.user.id:
            raise PermissionDenied("Only the applicant may edit this application.")
        if application.status not in {Application.Status.DRAFT, Application.Status.CORRECTION}:
            raise ValidationError({"status": "Only drafts and correction requests can be edited."})
        data = request.data.get("form_data", application.form_data)
        try:
            validate_form_data(application.service, data, require_all=False)
        except DjangoValidationError as exc:
            raise ValidationError(exc.message_dict if hasattr(exc, "message_dict") else exc.messages)
        application.form_data = data
        application.save(update_fields=["form_data", "updated_at"])
        write_audit(request.user, "application.draft_updated", application, request=request)
        return Response(ApplicationSerializer(application).data)


class ApplicationHistoryView(APIView):
    permission_classes = [IsActiveAccount]

    @extend_schema(responses=paginated_response("ApplicationHistoryPage", ApplicationEventSerializer))
    def get(self, request, pk):
        application = get_visible_application(request, pk)
        paginator = PageNumberPagination()
        page = paginator.paginate_queryset(application.history.select_related("actor"), request, view=self)
        return paginator.get_paginated_response(ApplicationEventSerializer(page, many=True).data)


class SubmitApplicationView(APIView):
    permission_classes = [IsActiveAccount]

    @extend_schema(request=None, responses=ApplicationSerializer)
    @transaction.atomic
    def post(self, request, pk):
        application = get_object_or_404(
            Application.objects.select_for_update().select_related("service", "department"),
            pk=pk, citizen=request.user,
        )
        if application.status not in {Application.Status.DRAFT, Application.Status.CORRECTION}:
            raise ValidationError({"status": "Application is not awaiting submission."})
        try:
            validate_form_data(application.service, application.form_data)
        except DjangoValidationError as exc:
            raise ValidationError(exc.message_dict if hasattr(exc, "message_dict") else exc.messages)
        for field in application.service.form_fields.filter(field_type="document", required=True):
            latest = Document.objects.filter(application=application, field_key=field.key).order_by("-version").first()
            if not latest or latest.verification_status in {
                Document.Verification.REJECTED, Document.Verification.CORRECTION,
            }:
                raise ValidationError({"documents": f"Upload required document: {field.label}."})
        next_status = Application.Status.RESUBMITTED if application.status == Application.Status.CORRECTION else Application.Status.SUBMITTED
        try:
            result = transition_application(
                application.pk, request.user, next_status,
                "resubmitted" if next_status == Application.Status.RESUBMITTED else "submitted",
                request=request,
            )
        except DjangoValidationError as exc:
            raise ValidationError(exc.message_dict if hasattr(exc, "message_dict") else exc.messages)
        return Response(ApplicationSerializer(result).data)


class WithdrawApplicationView(APIView):
    permission_classes = [IsActiveAccount]

    @extend_schema(request=None, responses=ApplicationSerializer)
    def post(self, request, pk):
        application = get_object_or_404(Application, pk=pk, citizen=request.user)
        try:
            result = transition_application(application.pk, request.user, Application.Status.WITHDRAWN,
                                            "withdrawn", request=request)
        except DjangoValidationError as exc:
            raise ValidationError(exc.message_dict if hasattr(exc, "message_dict") else exc.messages)
        return Response(ApplicationSerializer(result).data)


class OfficerActionView(APIView):
    permission_classes = [IsActiveAccount]
    action = ""

    @extend_schema(request=OfficerActionInputSerializer, responses=ApplicationSerializer)
    @transaction.atomic
    def post(self, request, pk):
        application = get_visible_application(request, pk, lock=True)
        if request.user.role not in OFFICER_ROLES or not can_manage_department(request.user, application.department):
            raise PermissionDenied("You may not act on this application.")
        note = str(request.data.get("reason", request.data.get("note", ""))).strip()
        try:
            if self.action in {"assign", "forward"}:
                assignee = get_object_or_404(User, pk=request.data.get("assignee_id"))
                result = assign_application(application.pk, request.user, assignee, action=self.action, note=note,
                                            request=request)
            elif self.action == "correction":
                if not note:
                    raise ValidationError({"reason": "A correction reason is required."})
                result = transition_application(application.pk, request.user, Application.Status.CORRECTION,
                                                "correction_requested", note, request=request)
            elif self.action == "approve":
                required_fields = application.service.form_fields.filter(field_type="document", required=True)
                for field in required_fields:
                    latest = Document.objects.filter(application=application, field_key=field.key).order_by("-version").first()
                    if not latest or latest.verification_status != Document.Verification.VERIFIED:
                        raise ValidationError({"documents": f"{field.label} must be verified before approval."})
                result = transition_application(application.pk, request.user, Application.Status.APPROVED,
                                                "approved", note, request=request)
            elif self.action == "reject":
                if not note:
                    raise ValidationError({"reason": "A rejection reason is required."})
                result = transition_application(application.pk, request.user, Application.Status.REJECTED,
                                                "rejected", note, request=request)
            else:
                raise ValidationError({"action": "Unsupported action."})
        except DjangoValidationError as exc:
            raise ValidationError(exc.message_dict if hasattr(exc, "message_dict") else exc.messages)
        return Response(ApplicationSerializer(result).data)


class AssignApplicationView(OfficerActionView):
    action = "assign"


class ForwardApplicationView(OfficerActionView):
    action = "forward"


class CorrectionApplicationView(OfficerActionView):
    action = "correction"


class ApproveApplicationView(OfficerActionView):
    action = "approve"


class RejectApplicationView(OfficerActionView):
    action = "reject"


class OfficerQueueView(ApplicationListView):
    permission_classes = [IsActiveAccount, IsStaffRole]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Application.objects.none()
        user = self.request.user
        queryset = super().get_queryset().filter(status__in=[
            Application.Status.SUBMITTED, Application.Status.ASSIGNED, Application.Status.UNDER_REVIEW,
            Application.Status.CORRECTION, Application.Status.RESUBMITTED,
        ])
        if user.role in {"officer", "department_admin"}:
            queryset = queryset.filter(assigned_to=user) if user.role == "officer" else queryset
        return queryset
