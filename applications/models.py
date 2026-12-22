import uuid

from django.conf import settings
from django.db import models
from django.utils import timezone


def new_reference():
    return f"ED-{timezone.now():%Y}-{uuid.uuid4().hex[:16].upper()}"


class Application(models.Model):
    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        SUBMITTED = "submitted", "Submitted"
        ASSIGNED = "assigned", "Assigned"
        UNDER_REVIEW = "under_review", "Under review"
        CORRECTION = "correction", "Correction requested"
        RESUBMITTED = "resubmitted", "Resubmitted"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"
        CERTIFICATE_ISSUED = "certificate_issued", "Certificate issued"
        WITHDRAWN = "withdrawn", "Withdrawn"

    reference = models.CharField(max_length=24, unique=True, default=new_reference, editable=False)
    citizen = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="applications")
    service = models.ForeignKey("catalog.Service", on_delete=models.PROTECT, related_name="applications")
    district = models.ForeignKey("catalog.District", on_delete=models.PROTECT, related_name="applications")
    department = models.ForeignKey("catalog.Department", on_delete=models.PROTECT, related_name="applications")
    lgd_district_code = models.CharField(max_length=20, blank=True, default="")
    lgd_state_code = models.CharField(max_length=20, blank=True, default="")
    lgd_subdistrict_code = models.CharField(max_length=20, blank=True, default="")
    lgd_village_code = models.CharField(max_length=20, blank=True, default="")
    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="assigned_applications"
    )
    status = models.CharField(max_length=24, choices=Status.choices, default=Status.DRAFT, db_index=True)
    form_data = models.JSONField(default=dict, blank=True)
    submitted_at = models.DateTimeField(null=True, blank=True)
    due_at = models.DateTimeField(null=True, blank=True, db_index=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["citizen", "status"]), models.Index(fields=["department", "status"])]

    def __str__(self):
        return self.reference


class ApplicationEvent(models.Model):
    application = models.ForeignKey(Application, on_delete=models.CASCADE, related_name="history")
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)
    from_status = models.CharField(max_length=24, blank=True)
    to_status = models.CharField(max_length=24)
    action = models.CharField(max_length=48)
    notes = models.TextField(blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at", "id"]
        constraints = [
            models.UniqueConstraint(fields=["application", "action"], condition=models.Q(
                action__in=["sla_warning", "sla_escalated"]
            ), name="unique_application_sla_event")
        ]


class Assignment(models.Model):
    application = models.ForeignKey(Application, on_delete=models.CASCADE, related_name="assignments")
    assigned_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="+")
    assigned_to = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="work_assignments")
    department = models.ForeignKey("catalog.Department", on_delete=models.PROTECT)
    note = models.TextField(blank=True)
    active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    closed_at = models.DateTimeField(null=True, blank=True)
