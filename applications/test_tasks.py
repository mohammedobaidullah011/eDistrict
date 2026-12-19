from datetime import timedelta

from django.test import TestCase
from django.utils import timezone

from accounts.models import User
from catalog.models import Department, District, Service
from .models import Application, ApplicationEvent
from .tasks import check_sla_breaches


class SLAMonitorTests(TestCase):
    def test_sla_task_records_once_and_notifies_department_admin(self):
        district = District.objects.create(name="Central", code="central")
        department = Department.objects.create(name="Planning", code="planning")
        admin = User.objects.create_user(
            email="admin@example.test", password="Test-password-314!",
            role=User.Role.DEPARTMENT_ADMIN, department=department, district=district,
        )
        citizen = User.objects.create_user(email="citizen@example.test", password="Test-password-314!")
        service = Service.objects.create(name="Permit", slug="permit", department=department)
        app = Application.objects.create(
            citizen=citizen, service=service, department=department, district=district,
            status=Application.Status.SUBMITTED,
            submitted_at=timezone.now() - timedelta(days=3),
            due_at=timezone.now() - timedelta(hours=1),
        )
        self.assertEqual(check_sla_breaches.run(), 1)
        self.assertEqual(check_sla_breaches.run(), 0)
        self.assertTrue(ApplicationEvent.objects.filter(application=app, action="sla_escalated").exists())
        self.assertEqual(admin.notifications.filter(category="sla").count(), 1)
