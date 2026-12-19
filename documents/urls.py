from django.urls import path

from .views import DocumentDownloadView, DocumentListCreateView, DocumentVerificationView

urlpatterns = [
    path("documents/", DocumentListCreateView.as_view(), name="document-list"),
    path("documents/<int:pk>/download/", DocumentDownloadView.as_view(), name="document-download"),
    path("documents/<int:pk>/verify/", DocumentVerificationView.as_view(), name="document-verify"),
]
