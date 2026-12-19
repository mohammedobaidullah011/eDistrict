from datetime import timedelta

from celery import shared_task
from django.db import transaction
from django.utils import timezone

from accounts.models import User
from common.services import notify_user, write_audit
from .models import Application, ApplicationEvent


@shared_task
def check_sla_breaches():
    now = timezone.now()
    active_statuses = [
        Application.Status.SUBMITTED, Application.Status.ASSIGNED, Application.Status.UNDER_REVIEW,
        Application.Status.CORRECTION, Application.Status.RESUBMITTED,
    ]
    processed = 0
    queryset = Application.objects.filter(status__in=active_statuses, due_at__isnull=False).select_related(
        "department", "citizen"
    )
    for application in queryset.iterator(chunk_size=250):
        policy = application.department.sla_policies.filter(is_active=True).first()
        warning_percent = policy.warning_after_percent if policy else 75
        escalation_percent = policy.escalation_after_percent if policy else 100
        start = application.submitted_at or application.created_at
        duration = application.due_at - start
        warning_at = application.due_at - duration * (1 - warning_percent / 100)
        escalation_at = application.due_at - duration * (1 - escalation_percent / 100)
        event_action = None
        if now >= escalation_at:
            event_action = "sla_escalated"
        elif now >= warning_at:
            event_action = "sla_warning"
        if not event_action or application.history.filter(action=event_action).exists():
            continue
        with transaction.atomic():
            locked_application = Application.objects.select_for_update().get(pk=application.pk)
            if locked_application.status not in active_statuses:
                continue
            if locked_application.history.filter(action=event_action).exists():
                continue
            ApplicationEvent.objects.create(
                application=locked_application, to_status=locked_application.status, action=event_action,
                notes="SLA threshold reached by scheduled monitor.",
                metadata={"due_at": locked_application.due_at.isoformat()},
            )
            target_role = (
                policy.escalation_role if event_action == "sla_escalated" and policy
                else "department_admin"
            )
            recipients = User.objects.filter(role=target_role, is_active=True, is_suspended=False)
            if target_role == "department_admin":
                recipients = recipients.filter(department_id=application.department_id)
            elif target_role == "district_admin":
                recipients = recipients.filter(district_id=application.district_id)
            title = "Application SLA escalation" if event_action == "sla_escalated" else "Application SLA warning"
            for recipient in recipients:
                notify_user(recipient, title, f"{locked_application.reference} requires attention.",
                            "sla", locked_application)
            write_audit(None, f"application.{event_action}", locked_application)
            processed += 1
    return processed
