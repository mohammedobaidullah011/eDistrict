from rest_framework.permissions import BasePermission, SAFE_METHODS


ADMIN_ROLES = {"department_admin", "district_admin", "super_admin"}
OFFICER_ROLES = ADMIN_ROLES | {"officer"}


class IsActiveAccount(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user and request.user.is_authenticated
            and request.user.is_active and not request.user.is_suspended
        )


class IsStaffRole(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role in OFFICER_ROLES)


class IsAdminRole(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role in ADMIN_ROLES)


class IsPublicOrAuthenticated(BasePermission):
    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return bool(
            request.user and request.user.is_authenticated
            and request.user.is_active and not request.user.is_suspended
        )


def can_manage_department(user, department):
    if user.role == "super_admin":
        return True
    if user.role == "district_admin":
        return user.district_id is not None
    return user.role in {"department_admin", "officer"} and user.department_id == department.id


def visible_applications(user, queryset):
    if user.role == "super_admin":
        return queryset
    if user.role == "district_admin":
        return queryset.filter(district_id=user.district_id)
    if user.role in {"officer", "department_admin"}:
        queryset = queryset.filter(department_id=user.department_id)
        if user.district_id:
            queryset = queryset.filter(district_id=user.district_id)
        return queryset
    return queryset.filter(citizen=user)
