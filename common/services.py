from audit.models import AuditLog
from notifications.models import Notification


def write_audit(actor, action, target, request=None, metadata=None, department=None):
    ip_address = None
    if request:
        ip_address = request.META.get("REMOTE_ADDR")
    application = getattr(target, "application", None) if target else None
    target_department = department or getattr(target, "department", None) or getattr(application, "department", None)
    target_district = getattr(target, "district", None) or getattr(application, "district", None)
    return AuditLog.objects.create(
        actor=actor if getattr(actor, "is_authenticated", False) else None,
        action=action,
        target_type=target.__class__.__name__ if target else "",
        target_id=str(target.pk) if target else "",
        department=target_department,
        district=target_district,
        ip_address=ip_address,
        metadata=metadata or {},
    )


def notify_user(recipient, title, message, category="application", target=None):
    if not recipient:
        return None
    return Notification.objects.create(
        recipient=recipient, title=title, message=message, category=category,
        target_type=target.__class__.__name__ if target else "",
        target_id=target.pk if target else None,
    )
