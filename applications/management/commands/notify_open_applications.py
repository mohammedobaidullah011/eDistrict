from django.core.management.base import BaseCommand
from django.db import transaction

from applications.models import Application
from applications.services import notify_application_task


class Command(BaseCommand):
    help = "Create missing staff notifications for existing open application work."

    @transaction.atomic
    def handle(self, *args, **options):
        open_statuses = [
            Application.Status.SUBMITTED,
            Application.Status.ASSIGNED,
            Application.Status.UNDER_REVIEW,
            Application.Status.RESUBMITTED,
        ]
        applications = Application.objects.filter(status__in=open_statuses).select_related(
            "service", "department", "assigned_to",
        )
        count = sum(notify_application_task(application, idempotent=True) for application in applications)
        self.stdout.write(self.style.SUCCESS(f"Created {count} staff task notifications."))
