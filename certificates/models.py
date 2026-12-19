import uuid

from django.conf import settings
from django.db import models


class Certificate(models.Model):
    application = models.OneToOneField("applications.Application", on_delete=models.PROTECT, related_name="certificate")
    verification_token = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    serial_number = models.CharField(max_length=40, unique=True)
    issued_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL)
    issued_at = models.DateTimeField(auto_now_add=True)
    is_demo = models.BooleanField(default=True, editable=False)

    class Meta:
        ordering = ["-issued_at"]
