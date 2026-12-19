import os
import uuid

from django.conf import settings
from django.db import models


def private_upload_path(instance, filename):
    extension = os.path.splitext(filename)[1].lower()[:12]
    return f"applications/{instance.application_id}/{uuid.uuid4().hex}{extension}"


class Document(models.Model):
    class Verification(models.TextChoices):
        PENDING = "pending", "Pending"
        VERIFIED = "verified", "Verified"
        REJECTED = "rejected", "Rejected"
        CORRECTION = "correction", "Correction requested"

    application = models.ForeignKey("applications.Application", on_delete=models.CASCADE, related_name="documents")
    field_key = models.SlugField(max_length=80)
    original_name = models.CharField(max_length=255)
    file = models.FileField(upload_to=private_upload_path)
    version = models.PositiveSmallIntegerField()
    uploaded_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="uploaded_documents")
    verification_status = models.CharField(max_length=16, choices=Verification.choices, default=Verification.PENDING)
    verification_note = models.TextField(blank=True)
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="verified_documents"
    )
    verified_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["field_key", "-version"]
        constraints = [
            models.UniqueConstraint(fields=["application", "field_key", "version"], name="unique_document_version")
        ]
