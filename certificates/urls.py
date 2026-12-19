from django.urls import path

from .views import CertificateDownloadView, IssueCertificateView, PublicCertificateVerifyView

urlpatterns = [
    path("applications/<int:application_id>/certificate/issue/", IssueCertificateView.as_view(),
         name="certificate-issue"),
    path("certificates/<int:pk>/download/", CertificateDownloadView.as_view(), name="certificate-download"),
    path("certificates/verify/<uuid:token>/", PublicCertificateVerifyView.as_view(), name="certificate-verify"),
]
