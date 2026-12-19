from django.urls import reverse
from rest_framework.test import APITestCase

from accounts.models import User
from applications.models import Application
from catalog.models import Department, District, Service
from .models import Certificate
from .views import DISCLAIMER


class DemoCertificateTests(APITestCase):
    def setUp(self):
        self.district = District.objects.create(name="East", code="east")
        self.department = Department.objects.create(name="Civil", code="civil")
        self.officer = User.objects.create_user(
            email="officer@example.test", password="Test-password-314!", role=User.Role.OFFICER,
            department=self.department, district=self.district,
        )
        self.citizen = User.objects.create_user(
            email="citizen@example.test", password="Test-password-314!", district=self.district,
        )
        self.service = Service.objects.create(name="Residence", slug="residence", department=self.department)
        self.application = Application.objects.create(
            citizen=self.citizen, service=self.service, district=self.district, department=self.department,
            status=Application.Status.APPROVED,
        )

    def test_issue_download_and_public_verify_are_explicitly_demo(self):
        self.client.force_authenticate(self.officer)
        response = self.client.post(reverse("certificate-issue", args=[self.application.pk]), {}, format="json")
        self.assertEqual(response.status_code, 201)
        cert = Certificate.objects.get(pk=response.data["id"])
        self.assertTrue(cert.is_demo)
        repeat = self.client.post(reverse("certificate-issue", args=[self.application.pk]), {}, format="json")
        self.assertEqual(repeat.status_code, 200)
        self.assertEqual(Certificate.objects.filter(application=self.application).count(), 1)
        self.client.force_authenticate(self.citizen)
        pdf = self.client.get(reverse("certificate-download", args=[cert.pk]))
        self.assertEqual(pdf.status_code, 200)
        self.assertEqual(pdf["Content-Type"], "application/pdf")
        self.client.force_authenticate(user=None)
        verification = self.client.get(reverse("certificate-verify", args=[cert.verification_token]))
        self.assertEqual(verification.status_code, 200)
        self.assertEqual(verification.data["disclaimer"], DISCLAIMER)
        self.assertTrue(verification.data["demo"])
        self.assertNotIn(self.citizen.email, str(verification.data))

    def test_only_approved_applications_can_receive_certificate(self):
        self.application.status = Application.Status.SUBMITTED
        self.application.save(update_fields=["status"])
        self.client.force_authenticate(self.officer)
        response = self.client.post(reverse("certificate-issue", args=[self.application.pk]), {}, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertFalse(Certificate.objects.filter(application=self.application).exists())
