from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.urls import reverse
from rest_framework.test import APITestCase

from accounts.models import User
from applications.models import Application
from catalog.models import Department, District, FormField, Service
from .models import Document


@override_settings(STORAGES={
    "default": {"BACKEND": "django.core.files.storage.InMemoryStorage"},
    "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
})
class PrivateDocumentTests(APITestCase):
    def setUp(self):
        self.district = District.objects.create(name="South", code="south")
        self.department = Department.objects.create(name="Records", code="records")
        self.citizen = User.objects.create_user(
            email="owner@example.test", password="Test-password-314!", district=self.district
        )
        self.other = User.objects.create_user(
            email="other@example.test", password="Test-password-314!", district=self.district
        )
        self.service = Service.objects.create(name="Record", slug="record", department=self.department)
        FormField.objects.create(service=self.service, key="proof", label="Proof",
                                 field_type="document", required=True)
        self.application = Application.objects.create(
            citizen=self.citizen, service=self.service, district=self.district, department=self.department,
        )

    def test_upload_versions_private_document_and_blocks_other_citizen(self):
        self.client.force_authenticate(self.citizen)
        url = reverse("document-list")
        for expected_version in (1, 2):
            upload = SimpleUploadedFile(f"proof-{expected_version}.pdf", b"%PDF-1.4\nvalid", content_type="application/pdf")
            response = self.client.post(url, {
                "application": self.application.pk, "field_key": "proof", "file": upload,
            }, format="multipart")
            self.assertEqual(response.status_code, 201)
            self.assertEqual(response.data["version"], expected_version)
            self.assertNotIn("file", response.data)
        document = Document.objects.order_by("-version").first()
        self.client.force_authenticate(self.other)
        response = self.client.get(reverse("document-download", args=[document.pk]))
        self.assertEqual(response.status_code, 403)

    def test_upload_rejects_mismatched_file_signature(self):
        self.client.force_authenticate(self.citizen)
        upload = SimpleUploadedFile("proof.pdf", b"not a pdf", content_type="application/pdf")
        response = self.client.post(reverse("document-list"), {
            "application": self.application.pk, "field_key": "proof", "file": upload,
        }, format="multipart")
        self.assertEqual(response.status_code, 400)

    def test_corrected_document_must_be_reuploaded_before_resubmission(self):
        officer = User.objects.create_user(
            email="officer@example.test", password="Test-password-314!",
            role=User.Role.OFFICER, department=self.department, district=self.district,
        )
        self.client.force_authenticate(self.citizen)
        self.client.post(reverse("document-list"), {
            "application": self.application.pk, "field_key": "proof",
            "file": SimpleUploadedFile("proof.pdf", b"%PDF-1.4\nproof", content_type="application/pdf"),
        }, format="multipart")
        self.application.status = Application.Status.UNDER_REVIEW
        self.application.assigned_to = officer
        self.application.save(update_fields=["status", "assigned_to"])
        Document.objects.filter(application=self.application).update(
            verification_status=Document.Verification.CORRECTION
        )
        self.client.force_authenticate(officer)
        correction = self.client.post(reverse("officer-correction", args=[self.application.pk]), {
            "reason": "Upload a readable copy.",
        }, format="json")
        self.assertEqual(correction.status_code, 200)
        self.client.force_authenticate(self.citizen)
        response = self.client.post(reverse("application-submit", args=[self.application.pk]), {}, format="json")
        self.assertEqual(response.status_code, 400)
        upload = self.client.post(reverse("document-list"), {
            "application": self.application.pk, "field_key": "proof",
            "file": SimpleUploadedFile("proof-v2.pdf", b"%PDF-1.4\nproof-v2", content_type="application/pdf"),
        }, format="multipart")
        self.assertEqual(upload.data["version"], 2)
        response = self.client.post(reverse("application-submit", args=[self.application.pk]), {}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["status"], Application.Status.RESUBMITTED)
