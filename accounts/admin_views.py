from django.shortcuts import get_object_or_404
from rest_framework import generics
from rest_framework.exceptions import PermissionDenied

from common.permissions import IsActiveAccount, IsAdminRole
from common.services import write_audit
from .admin_serializers import AdminUserSerializer
from .models import User


class AdminUserListView(generics.ListCreateAPIView):
    serializer_class = AdminUserSerializer
    permission_classes = [IsActiveAccount, IsAdminRole]
    search_fields = ["email", "first_name", "last_name"]
    filterset_fields = ["role", "department", "district", "is_active", "is_suspended"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return User.objects.none()
        user = self.request.user
        queryset = User.objects.select_related("department", "district")
        if user.role == "super_admin":
            return queryset
        if user.role == "district_admin":
            return queryset.filter(district_id=user.district_id)
        queryset = queryset.filter(department_id=user.department_id)
        if user.district_id:
            queryset = queryset.filter(district_id=user.district_id)
        return queryset

    def perform_create(self, serializer):
        user = serializer.save()
        write_audit(self.request.user, "user.created", user, request=self.request,
                    metadata={"role": user.role})


class AdminUserDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = AdminUserSerializer
    permission_classes = [IsActiveAccount, IsAdminRole]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return User.objects.none()
        user = self.request.user
        queryset = User.objects.select_related("department", "district")
        if user.role == "super_admin":
            return queryset
        if user.role == "district_admin":
            return queryset.filter(district_id=user.district_id)
        queryset = queryset.filter(department_id=user.department_id)
        if user.district_id:
            queryset = queryset.filter(district_id=user.district_id)
        return queryset

    def perform_update(self, serializer):
        target = self.get_object()
        if self.request.user.role != "super_admin" and target.role == "super_admin":
            raise PermissionDenied("Only a super admin may manage super admin accounts.")
        instance = serializer.save()
        write_audit(self.request.user, "user.role_updated", instance, request=self.request,
                    metadata={"role": instance.role})
