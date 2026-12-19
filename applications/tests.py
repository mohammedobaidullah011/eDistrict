from django.core.exceptions import ValidationError
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APITestCase

from accounts.models import User
from catalog.models import Department, District, FormField, Service
from .models import Application, ApplicationEvent
from .services import transition_application


class ApplicationWorkflowTests(APITestCase):
    def setUp(self):
        self.district = District.objects.create(name="North", code="north")
        self.department = Department.objects.create(name="Revenue", code="revenue")
        self.citizen = User.objects.create_user(
            email="citizen@example.test", password="Test-password-314!", district=self.district
        )
        self.officer = User.objects.create_user(
            email="officer@example.test", password="Test-password-314!", role=User.Role.OFFICER,
            district=self.district, department=self.department,
        )
        self.service = Service.objects.create(
            name="Income Certificate", slug="income-certificate", department=self.department,
            sla_working_days=10,
        )
        FormField.objects.create(service=self.service, key="income", label="Annual income",
                                 field_type="number", required=True, validation_rules={"min": 0})

    def test_draft_accepts_incomplete_data_but_submit_validates_required_fields(self):
        self.client.force_authenticate(self.citizen)
        response = self.client.post(reverse("application-drafts"), {
            "service_id": self.service.pk, "form_data": {},
        }, format="json")
        self.assertEqual(response.status_code, 201)
        application_id = response.data["id"]
        response = self.client.post(reverse("application-submit", args=[application_id]), {}, format="json")
        self.assertEqual(response.status_code, 400)
        app = Application.objects.get(pk=application_id)
        self.assertEqual(app.status, Application.Status.DRAFT)

    def test_submit_records_history_and_sets_sla_due_date(self):
        application = Application.objects.create(
            citizen=self.citizen, service=self.service, district=self.district,
            department=self.department, form_data={"income": 1234},
        )
        self.client.force_authenticate(self.citizen)
        response = self.client.post(reverse("application-submit", args=[application.pk]), {}, format="json")
        self.assertEqual(response.status_code, 200)
        application.refresh_from_db()
        self.assertEqual(application.status, Application.Status.SUBMITTED)
        self.assertIsNotNone(application.due_at)
        self.assertTrue(application.history.filter(action="submitted").exists())

    def test_transition_rejects_invalid_edges_without_mutating_state(self):
        application = Application.objects.create(
            citizen=self.citizen, service=self.service, district=self.district, department=self.department,
        )
        with self.assertRaises(ValidationError):
            transition_application(application.pk, self.officer, Application.Status.APPROVED, "approved")
        application.refresh_from_db()
        self.assertEqual(application.status, Application.Status.DRAFT)

    def test_applicant_cannot_read_another_citizens_application(self):
        application = Application.objects.create(
            citizen=self.citizen, service=self.service, district=self.district, department=self.department,
        )
        other = User.objects.create_user(
            email="other@example.test", password="Test-password-314!", district=self.district
        )
        self.client.force_authenticate(other)
        response = self.client.get(reverse("application-detail", args=[application.pk]))
        self.assertEqual(response.status_code, 404)

    def test_officer_queue_requires_staff_role(self):
        self.client.force_authenticate(self.citizen)
        response = self.client.get(reverse("officer-queue"))
        self.assertEqual(response.status_code, 403)

    def test_department_officer_assignment_is_audited_and_changes_status(self):
        application = Application.objects.create(
            citizen=self.citizen, service=self.service, district=self.district, department=self.department,
            status=Application.Status.SUBMITTED,
        )
        self.client.force_authenticate(self.officer)
        response = self.client.post(reverse("officer-assign", args=[application.pk]), {
            "assignee_id": self.officer.pk, "note": "Initial review",
        }, format="json")
        self.assertEqual(response.status_code, 200)
        application.refresh_from_db()
        self.assertEqual(application.status, Application.Status.ASSIGNED)
        self.assertEqual(application.assigned_to_id, self.officer.pk)
        self.assertTrue(application.history.filter(action="assign").exists())

    def test_staff_list_is_scoped_to_its_department_and_district(self):
        elsewhere = District.objects.create(name="South", code="south")
        another_citizen = User.objects.create_user(
            email="south@example.test", password="Test-password-314!", district=elsewhere
        )
        Application.objects.create(
            citizen=another_citizen, service=self.service, district=elsewhere,
            department=self.department, status=Application.Status.SUBMITTED,
        )
        Application.objects.create(
            citizen=self.citizen, service=self.service, district=self.district,
            department=self.department, status=Application.Status.SUBMITTED,
        )
        self.client.force_authenticate(self.officer)
        response = self.client.get(reverse("application-list"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["district"], self.district.pk)
