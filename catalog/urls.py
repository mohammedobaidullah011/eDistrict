from django.urls import path

from .views import (
    DepartmentAdminDetailView, DepartmentAdminListCreateView, DepartmentListView, DistrictAdminDetailView,
    DistrictAdminListCreateView, DistrictListView, ServiceAdminDetailView, ServiceAdminListCreateView,
    ServiceFieldsView, ServiceListView, SLAPolicyAdminDetailView, SLAPolicyAdminListCreateView,
)

urlpatterns = [
    path("districts/", DistrictListView.as_view(), name="district-list"),
    path("departments/", DepartmentListView.as_view(), name="department-list"),
    path("services/", ServiceListView.as_view(), name="service-list"),
    path("services/<int:service_id>/form/", ServiceFieldsView.as_view(), name="service-form"),
    path("admin/services/", ServiceAdminListCreateView.as_view(), name="admin-service-list"),
    path("admin/services/<int:pk>/", ServiceAdminDetailView.as_view(), name="admin-service-detail"),
    path("admin/services/<int:service_id>/form/", ServiceFieldsView.as_view(), name="admin-service-form"),
    path("admin/departments/", DepartmentAdminListCreateView.as_view(), name="admin-department-list"),
    path("admin/departments/<int:pk>/", DepartmentAdminDetailView.as_view(), name="admin-department-detail"),
    path("admin/districts/", DistrictAdminListCreateView.as_view(), name="admin-district-list"),
    path("admin/districts/<int:pk>/", DistrictAdminDetailView.as_view(), name="admin-district-detail"),
    path("admin/sla-policies/", SLAPolicyAdminListCreateView.as_view(), name="admin-sla-policy-list"),
    path("admin/sla-policies/<int:pk>/", SLAPolicyAdminDetailView.as_view(), name="admin-sla-policy-detail"),
]
