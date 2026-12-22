import re
from datetime import datetime, time, timedelta
from math import isfinite

from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.db import transaction
from django.utils import timezone
from django.utils.dateparse import parse_date

from common.services import notify_user, write_audit
from .models import Application, ApplicationEvent, Assignment

TRANSITIONS = {
    Application.Status.DRAFT: {Application.Status.SUBMITTED, Application.Status.WITHDRAWN},
    Application.Status.SUBMITTED: {Application.Status.ASSIGNED, Application.Status.WITHDRAWN},
    Application.Status.ASSIGNED: {Application.Status.UNDER_REVIEW, Application.Status.CORRECTION},
    Application.Status.UNDER_REVIEW: {
        Application.Status.CORRECTION, Application.Status.APPROVED, Application.Status.REJECTED,
    },
    Application.Status.CORRECTION: {Application.Status.RESUBMITTED, Application.Status.WITHDRAWN},
    Application.Status.RESUBMITTED: {
        Application.Status.UNDER_REVIEW, Application.Status.CORRECTION,
        Application.Status.APPROVED, Application.Status.REJECTED,
    },
    Application.Status.APPROVED: {Application.Status.CERTIFICATE_ISSUED},
    Application.Status.REJECTED: set(),
    Application.Status.CERTIFICATE_ISSUED: set(),
    Application.Status.WITHDRAWN: set(),
}


def add_working_days(start, days):
    current = start
    added = 0
    while added < days:
        current += timedelta(days=1)
        if current.weekday() < 5:
            added += 1
    return timezone.make_aware(datetime.combine(current, time.max))


def validate_form_data(service, data, require_all=True):
    if not isinstance(data, dict):
        raise ValidationError({"form_data": "Expected an object."})
    errors = {}
    fields = list(service.form_fields.all())
    for field in fields:
        value = data.get(field.key)
        visibility = field.visibility_rules or {}
        depends_on = visibility.get("field")
        if depends_on and data.get(depends_on) != visibility.get("equals"):
            continue
        if field.field_type == "document":
            continue
        if value in (None, ""):
            if field.required and require_all:
                errors[field.key] = "This field is required."
            continue
        if isinstance(value, (dict, list)):
            errors[field.key] = "Enter a single value."
            continue
        rules = field.validation_rules or {}
        if field.field_type == "number":
            if isinstance(value, bool):
                errors[field.key] = "Enter a valid number."
                continue
            try:
                numeric = float(value)
            except (TypeError, ValueError):
                errors[field.key] = "Enter a valid number."
                continue
            if not isfinite(numeric):
                errors[field.key] = "Enter a finite number."
                continue
            if "min" in rules and numeric < rules["min"]:
                errors[field.key] = f"Must be at least {rules['min']}."
            if "max" in rules and numeric > rules["max"]:
                errors[field.key] = f"Must be at most {rules['max']}."
        elif field.field_type == "date" and (not isinstance(value, str) or not parse_date(value)):
            errors[field.key] = "Enter a date in YYYY-MM-DD format."
        elif field.field_type == "boolean" and not isinstance(value, bool):
            errors[field.key] = "Enter true or false."
        elif field.field_type in {"text", "textarea"} and not isinstance(value, str):
            errors[field.key] = "Enter text."
        if field.field_type == "select" and field.options and value not in field.options:
            errors[field.key] = "Select one of the available options."
        if "min_length" in rules and len(str(value)) < rules["min_length"]:
            errors[field.key] = f"Must contain at least {rules['min_length']} characters."
        if "max_length" in rules and len(str(value)) > rules["max_length"]:
            errors[field.key] = f"Must contain at most {rules['max_length']} characters."
        if "pattern" in rules and not re.fullmatch(rules["pattern"], str(value)):
            errors[field.key] = "Value has an invalid format."
    for rule in (service.eligibility_rules or {}).get("required_equals", []):
        if data.get(rule.get("field")) != rule.get("value"):
            errors[rule.get("field", "eligibility")] = rule.get("message", "Does not meet eligibility criteria.")
    if errors:
        raise ValidationError(errors)


def notify_application_task(application, idempotent=False):
    User = get_user_model()
    assignee = application.assigned_to
    if assignee and assignee.is_active and not assignee.is_suspended:
        recipients = [assignee]
    else:
        recipients = list(User.objects.filter(
            department_id=application.department_id,
            role__in=["officer", "department_admin"],
            is_active=True,
            is_suspended=False,
        ))
        if not recipients:
            recipients = list(User.objects.filter(
                role="super_admin", is_active=True, is_suspended=False,
            ))

    title = f"Application requires attention: {application.reference}"
    message = (
        f"{application.service.name} is {application.get_status_display().lower()} "
        "and is available in the application queue."
    )
    created = 0
    for recipient in recipients:
        if idempotent and recipient.notifications.filter(
            category="task", target_type="Application", target_id=application.pk,
        ).exists():
            continue
        notify_user(recipient, title, message, category="task", target=application)
        created += 1
    return created


@transaction.atomic
def transition_application(application_id, actor, target_status, action, notes="", metadata=None, request=None):
    application = Application.objects.select_for_update().select_related(
        "citizen", "department", "service"
    ).get(pk=application_id)
    if target_status not in TRANSITIONS.get(application.status, set()):
        raise ValidationError({"status": f"Cannot move from {application.status} to {target_status}."})
    old_status = application.status
    application.status = target_status
    if target_status == Application.Status.SUBMITTED and not application.submitted_at:
        application.submitted_at = timezone.now()
        application.due_at = add_working_days(timezone.localdate(), application.service.sla_working_days)
    if target_status in {Application.Status.APPROVED, Application.Status.REJECTED,
                         Application.Status.CERTIFICATE_ISSUED, Application.Status.WITHDRAWN}:
        application.completed_at = timezone.now()
    application.save()
    ApplicationEvent.objects.create(
        application=application, actor=actor, from_status=old_status, to_status=target_status,
        action=action, notes=notes, metadata=metadata or {},
    )
    write_audit(actor, f"application.{action}", application, request=request,
                metadata={"from": old_status, "to": target_status})
    if target_status in {Application.Status.SUBMITTED, Application.Status.RESUBMITTED}:
        notify_user(
            application.citizen,
            f"Application {application.reference} received",
            f"Your {application.service.name} application is now {application.get_status_display().lower()}.",
            target=application,
        )
        notify_application_task(application)
    elif target_status == Application.Status.ASSIGNED:
        notify_application_task(application)
    elif application.citizen_id != getattr(actor, "id", None):
        notify_user(application.citizen, f"Application {application.reference} updated",
                    f"Your application status is now {application.get_status_display()}.",
                    target=application)
    return application


@transaction.atomic
def assign_application(application_id, actor, assignee, action="assigned", note="", request=None):
    application = Application.objects.select_for_update().select_related("department").get(pk=application_id)
    if assignee.department_id != application.department_id or assignee.role not in {"officer", "department_admin"}:
        raise ValidationError({"assignee": "Assignee must be an active officer in the application's department."})
    if not assignee.is_active or assignee.is_suspended:
        raise ValidationError({"assignee": "Assignee account is unavailable."})
    if application.status == Application.Status.SUBMITTED:
        target = Application.Status.ASSIGNED
    elif application.status in {Application.Status.ASSIGNED, Application.Status.UNDER_REVIEW,
                                Application.Status.RESUBMITTED}:
        target = Application.Status.UNDER_REVIEW
    else:
        raise ValidationError({"status": "This application cannot be assigned in its current state."})
    Assignment.objects.filter(application=application, active=True).update(active=False, closed_at=timezone.now())
    Assignment.objects.create(application=application, assigned_by=actor, assigned_to=assignee,
                              department=application.department, note=note)
    application.assigned_to = assignee
    application.save(update_fields=["assigned_to", "updated_at"])
    return transition_application(application.pk, actor, target, action, note, {"assignee_id": assignee.pk}, request)
