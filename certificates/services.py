import uuid

from django.core.exceptions import ValidationError
from django.db import transaction

from applications.models import Application
from applications.services import transition_application
from common.services import write_audit
from .models import Certificate


@transaction.atomic
def issue_demo_certificate(application_id, actor, request=None):
    application = Application.objects.select_for_update().get(pk=application_id)
    existing = Certificate.objects.filter(application=application).first()
    if existing:
        return existing
    if application.status != Application.Status.APPROVED:
        raise ValidationError({"status": "A certificate can only be issued for an approved application."})
    certificate = Certificate.objects.create(
        application=application, issued_by=actor, serial_number=f"DEMO-{uuid.uuid4().hex[:12].upper()}",
        is_demo=True,
    )
    transition_application(application.pk, actor, Application.Status.CERTIFICATE_ISSUED,
                           "demo_certificate_issued", request=request)
    write_audit(actor, "certificate.demo_issued", certificate, request=request)
    return certificate
