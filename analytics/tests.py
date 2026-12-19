from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APITestCase

from accounts.models import User
from applications.models import Application
from catalog.models import Department, District, Service


class DatabaseAnalyticsTests(APITestCase):
    def setUp(self):
        self.district = District.objects.create(name="West", code="west")
        self.department = Department.objects.create(name="Health", code="health")
        self.admin = User.objects.create_user(
            email="admin@example.test", password="Test-password-314!",
            role=User.Role.DEPARTMENT_ADMIN, department=self.department, district=self.district,
        )
        self.citizen = User.objects.create_user(
            email="citizen@example.test", password="Test-password-314!", district=self.district,
        )
        self.service = Service.objects.create(name="Health Card", slug="health-card", department=self.department)
        Application.objects.create(
            citizen=self.citizen, service=self.service, district=self.district,
            department=self.department, status=Application.Status.SUBMITTED,
        )

    def test_summary_is_computed_from_current_application_rows(self):
        self.client.force_authenticate(self.admin)
        response = self.client.get(reverse("analytics-summary"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total_applications"], 1)
        self.assertEqual(response.data["pending"], 1)
        self.assertEqual(response.data["by_status"], {"submitted": 1})

    def test_completed_turnaround_metrics_come_from_recorded_timestamps(self):
        application = Application.objects.get()
        submitted_at = timezone.now()
        application.status = Application.Status.APPROVED
        application.submitted_at = submitted_at
        application.completed_at = submitted_at
        application.due_at = submitted_at
        application.save(update_fields=["status", "submitted_at", "completed_at", "due_at"])
        self.client.force_authenticate(self.admin)
        response = self.client.get(reverse("analytics-summary"))
        self.assertEqual(response.data["completed"], 1)
        self.assertEqual(response.data["on_time_completed"], 1)
        self.assertEqual(response.data["average_turnaround_seconds"], 0)

    def test_csv_export_contains_database_records(self):
        self.client.force_authenticate(self.admin)
        response = self.client.get(reverse("analytics-export"))
        self.assertEqual(response.status_code, 200)
        self.assertIn(b"Health Card", b"".join(response.streaming_content))
