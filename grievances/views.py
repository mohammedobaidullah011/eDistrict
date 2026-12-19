from django.shortcuts import get_object_or_404
from rest_framework import generics
from rest_framework.exceptions import PermissionDenied, ValidationError

from applications.models import Application
from common.permissions import IsActiveAccount, OFFICER_ROLES, can_manage_department
from common.services import notify_user, write_audit
from .models import Grievance
from .serializers import GrievanceSerializer


class GrievanceListCreateView(generics.ListCreateAPIView):
    serializer_class = GrievanceSerializer
    permission_classes = [IsActiveAccount]
    search_fields = ["reference", "subject", "description"]
    filterset_fields = ["status", "department"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Grievance.objects.none()
        user = self.request.user
        queryset = Grievance.objects.select_related("citizen", "department", "application", "assigned_to")
        if user.role == "super_admin":
            return queryset
        if user.role == "district_admin":
            return queryset.filter(citizen__district_id=user.district_id)
        if user.role in {"officer", "department_admin"}:
            queryset = queryset.filter(department_id=user.department_id)
            if user.district_id:
                queryset = queryset.filter(citizen__district_id=user.district_id)
            return queryset
        return queryset.filter(citizen=user)

    def perform_create(self, serializer):
        application = None
        app_id = self.request.data.get("application")
        if app_id:
            application = get_object_or_404(Application, pk=app_id, citizen=self.request.user)
            department = application.department
        else:
            from catalog.models import Department
            department = get_object_or_404(Department, pk=self.request.data.get("department"), is_active=True)
        grievance = serializer.save(citizen=self.request.user, application=application, department=department)
        write_audit(self.request.user, "grievance.created", grievance, request=self.request)


class GrievanceDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = GrievanceSerializer
    permission_classes = [IsActiveAccount]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Grievance.objects.none()
        return _grievance_queryset_for_user(self.request.user)

    def perform_update(self, serializer):
        grievance = self.get_object()
        if self.request.user.role not in OFFICER_ROLES or not can_manage_department(self.request.user, grievance.department):
            raise PermissionDenied("Only the responsible department can update this grievance.")
        status_value = self.request.data.get("status", grievance.status)
        if status_value not in Grievance.Status.values:
            raise ValidationError({"status": "Invalid grievance status."})
        if status_value == Grievance.Status.RESOLVED and not self.request.data.get("resolution", grievance.resolution):
            raise ValidationError({"resolution": "A resolution note is required."})
        grievance = serializer.save(status=status_value,
                                   resolution=self.request.data.get("resolution", grievance.resolution))
        if grievance.status == Grievance.Status.RESOLVED:
            notify_user(grievance.citizen, f"Grievance {grievance.reference} resolved",
                        grievance.resolution or "Your grievance has been resolved.", "grievance", grievance)
        write_audit(self.request.user, "grievance.updated", grievance, request=self.request)


def _grievance_queryset_for_user(user):
    queryset = Grievance.objects.select_related("citizen", "department", "application", "assigned_to")
    if user.role == "super_admin":
        return queryset
    if user.role == "district_admin":
        return queryset.filter(citizen__district_id=user.district_id)
    if user.role in {"officer", "department_admin"}:
        queryset = queryset.filter(department_id=user.department_id)
        if user.district_id:
            queryset = queryset.filter(citizen__district_id=user.district_id)
        return queryset
    return queryset.filter(citizen=user)
