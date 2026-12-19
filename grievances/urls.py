from django.urls import path

from .views import GrievanceDetailView, GrievanceListCreateView

urlpatterns = [
    path("grievances/", GrievanceListCreateView.as_view(), name="grievance-list"),
    path("grievances/<int:pk>/", GrievanceDetailView.as_view(), name="grievance-detail"),
]
