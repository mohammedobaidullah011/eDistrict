from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView
from drf_spectacular.utils import extend_schema

from common.permissions import IsActiveAccount, IsAdminRole, IsPublicOrAuthenticated
from common.services import write_audit
from .models import Department, District, FormField, Service, SLAPolicy
from .serializers import (
    DepartmentSerializer, DistrictSerializer, FormFieldSerializer, ServiceSerializer, SLAPolicySerializer,
)


class DistrictListView(generics.ListAPIView):
    queryset = District.objects.filter(is_active=True)
    serializer_class = DistrictSerializer
    permission_classes = [permissions.AllowAny]


class DepartmentListView(generics.ListAPIView):
    queryset = Department.objects.filter(is_active=True)
    serializer_class = DepartmentSerializer
    permission_classes = [permissions.AllowAny]
    search_fields = ["name", "code"]


class ServiceListView(generics.ListAPIView):
    serializer_class = ServiceSerializer
    permission_classes = [permissions.AllowAny]
    search_fields = ["name", "description"]
    filterset_fields = ["department", "districts"]
    ordering_fields = ["name", "fee", "sla_working_days"]

    def get_queryset(self):
        return Service.objects.filter(is_active=True).select_related("department").prefetch_related("form_fields")


class ServiceAdminListCreateView(generics.ListCreateAPIView):
    serializer_class = ServiceSerializer
    permission_classes = [IsActiveAccount, IsAdminRole]
    search_fields = ["name", "slug"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Service.objects.none()
        user = self.request.user
        queryset = Service.objects.all().select_related("department").prefetch_related("form_fields")
        if user.role in {"department_admin", "officer"}:
            return queryset.filter(department_id=user.department_id)
        return queryset

    def perform_create(self, serializer):
        department = serializer.validated_data["department"]
        if self.request.user.role != "super_admin" and self.request.user.department_id != department.id:
            raise PermissionDenied("You may only manage services for your department.")
        service = serializer.save(created_by=self.request.user)
        write_audit(self.request.user, "service.created", service, request=self.request)


class ServiceAdminDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = ServiceSerializer
    permission_classes = [IsActiveAccount, IsAdminRole]
    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Service.objects.none()
        user = self.request.user
        queryset = Service.objects.all().select_related("department").prefetch_related("form_fields")
        if user.role in {"department_admin", "officer"}:
            return queryset.filter(department_id=user.department_id)
        return queryset

    def perform_update(self, serializer):
        instance = self.get_object()
        department = serializer.validated_data.get("department", instance.department)
        if self.request.user.role != "super_admin" and self.request.user.department_id != department.id:
            raise PermissionDenied("You may only manage services for your department.")
        service = serializer.save()
        write_audit(self.request.user, "service.updated", service, request=self.request)


class ServiceFieldsView(APIView):
    permission_classes = [IsPublicOrAuthenticated]

    @extend_schema(responses=FormFieldSerializer(many=True))
    def get(self, request, service_id):
        service = get_object_or_404(Service, pk=service_id, is_active=True)
        return Response(FormFieldSerializer(service.form_fields.all(), many=True).data)

    @extend_schema(request=FormFieldSerializer(many=True), responses=FormFieldSerializer(many=True))
    @transaction.atomic
    def put(self, request, service_id):
        service = get_object_or_404(Service, pk=service_id)
        if request.user.role not in {"super_admin", "department_admin"} or (
            request.user.role != "super_admin" and request.user.department_id != service.department_id
        ):
            raise PermissionDenied("You may not edit this service's form.")
        submitted = request.data if isinstance(request.data, list) else request.data.get("fields", [])
        if not isinstance(submitted, list):
            return Response({"detail": "fields must be a list."}, status=400)
        service.form_fields.all().delete()
        serializer = FormFieldSerializer(data=submitted, many=True)
        serializer.is_valid(raise_exception=True)
        serializer.save(service=service)
        write_audit(request.user, "service.form_updated", service, request=request)
        return Response(serializer.data)


class DepartmentAdminListCreateView(generics.ListCreateAPIView):
    serializer_class = DepartmentSerializer
    permission_classes = [IsActiveAccount, IsAdminRole]
    search_fields = ["name", "code"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Department.objects.none()
        user = self.request.user
        qs = Department.objects.all()
        if user.role in {"department_admin", "officer"}:
            return qs.filter(pk=user.department_id)
        if user.role == "district_admin":
            return qs.none()
        return qs

    def perform_create(self, serializer):
        if self.request.user.role != "super_admin":
            raise PermissionDenied("Only a super admin may create departments.")
        instance = serializer.save()
        write_audit(self.request.user, "department.created", instance, request=self.request)


class DepartmentAdminDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = DepartmentSerializer
    permission_classes = [IsActiveAccount, IsAdminRole]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Department.objects.none()
        user = self.request.user
        qs = Department.objects.all()
        if user.role in {"department_admin", "officer"}:
            return qs.filter(pk=user.department_id)
        if user.role == "district_admin":
            return qs.none()
        return qs

    def perform_update(self, serializer):
        instance = serializer.save()
        write_audit(self.request.user, "department.updated", instance, request=self.request)


class DistrictAdminListCreateView(generics.ListCreateAPIView):
    serializer_class = DistrictSerializer
    permission_classes = [IsActiveAccount, IsAdminRole]
    search_fields = ["name", "code", "state_name"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return District.objects.none()
        if self.request.user.role == "super_admin":
            return District.objects.all()
        return District.objects.filter(pk=self.request.user.district_id)

    def perform_create(self, serializer):
        if self.request.user.role != "super_admin":
            raise PermissionDenied("Only a super admin may create districts.")
        instance = serializer.save()
        write_audit(self.request.user, "district.created", instance, request=self.request)


class DistrictAdminDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = DistrictSerializer
    permission_classes = [IsActiveAccount, IsAdminRole]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return District.objects.none()
        if self.request.user.role == "super_admin":
            return District.objects.all()
        return District.objects.filter(pk=self.request.user.district_id)

    def perform_update(self, serializer):
        instance = serializer.save()
        write_audit(self.request.user, "district.updated", instance, request=self.request)


class SLAPolicyAdminListCreateView(generics.ListCreateAPIView):
    serializer_class = SLAPolicySerializer
    permission_classes = [IsActiveAccount, IsAdminRole]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return SLAPolicy.objects.none()
        queryset = SLAPolicy.objects.select_related("department")
        user = self.request.user
        if user.role in {"department_admin", "officer"}:
            return queryset.filter(department_id=user.department_id)
        if user.role == "district_admin":
            return queryset.none()
        return queryset

    def perform_create(self, serializer):
        department = serializer.validated_data["department"]
        if self.request.user.role != "super_admin" and self.request.user.department_id != department.id:
            raise PermissionDenied("You may only configure your department's SLA policy.")
        policy = serializer.save()
        write_audit(self.request.user, "sla_policy.created", policy, request=self.request)


class SLAPolicyAdminDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = SLAPolicySerializer
    permission_classes = [IsActiveAccount, IsAdminRole]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return SLAPolicy.objects.none()
        queryset = SLAPolicy.objects.select_related("department")
        user = self.request.user
        if user.role in {"department_admin", "officer"}:
            return queryset.filter(department_id=user.department_id)
        if user.role == "district_admin":
            return queryset.none()
        return queryset

    def perform_update(self, serializer):
        if self.request.user.role != "super_admin" and (
            serializer.validated_data.get("department", self.get_object().department).id
            != self.request.user.department_id
        ):
            raise PermissionDenied("You may only configure your department's SLA policy.")
        policy = serializer.save()
        write_audit(self.request.user, "sla_policy.updated", policy, request=self.request)

    def perform_destroy(self, instance):
        write_audit(self.request.user, "sla_policy.deleted", instance, request=self.request)
        instance.delete()
