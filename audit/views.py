from rest_framework import generics
from rest_framework.exceptions import PermissionDenied

from common.permissions import IsActiveAccount, IsAdminRole
from .models import AuditLog
from .serializers import AuditLogSerializer


class AuditLogListView(generics.ListAPIView):
    serializer_class = AuditLogSerializer
    permission_classes = [IsActiveAccount, IsAdminRole]
    search_fields = ["action", "target_type", "target_id", "actor__email"]
    filterset_fields = ["action", "target_type", "department"]
    ordering_fields = ["created_at", "action"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return AuditLog.objects.none()
        user = self.request.user
        queryset = AuditLog.objects.select_related("actor", "department")
        if user.role == "super_admin":
            return queryset
        if user.role == "district_admin":
            return queryset.filter(district_id=user.district_id)
        queryset = queryset.filter(department_id=user.department_id)
        if user.district_id:
            queryset = queryset.filter(district_id=user.district_id)
        return queryset
