from django.conf import settings
from django.db import models
from django.utils.text import slugify


class District(models.Model):
    name = models.CharField(max_length=120, unique=True)
    code = models.SlugField(max_length=24, unique=True)
    state_name = models.CharField(max_length=120, blank=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.name


class Department(models.Model):
    name = models.CharField(max_length=160, unique=True)
    code = models.SlugField(max_length=32, unique=True)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class Service(models.Model):
    class FieldType(models.TextChoices):
        TEXT = "text", "Text"
        TEXTAREA = "textarea", "Long text"
        NUMBER = "number", "Number"
        DATE = "date", "Date"
        SELECT = "select", "Select"
        BOOLEAN = "boolean", "Yes/no"
        DOCUMENT = "document", "Document upload"

    name = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True)
    description = models.TextField(blank=True)
    department = models.ForeignKey(Department, on_delete=models.PROTECT, related_name="services")
    districts = models.ManyToManyField(District, blank=True, related_name="services")
    fee = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    sla_working_days = models.PositiveSmallIntegerField(default=15)
    eligibility_rules = models.JSONField(default=dict, blank=True)
    is_active = models.BooleanField(default=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="created_services"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class FormField(models.Model):
    service = models.ForeignKey(Service, on_delete=models.CASCADE, related_name="form_fields")
    key = models.SlugField(max_length=80)
    label = models.CharField(max_length=160)
    field_type = models.CharField(max_length=16, choices=Service.FieldType.choices, default=Service.FieldType.TEXT)
    required = models.BooleanField(default=False)
    order = models.PositiveSmallIntegerField(default=0)
    options = models.JSONField(default=list, blank=True)
    validation_rules = models.JSONField(default=dict, blank=True)
    visibility_rules = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ["order", "id"]
        constraints = [models.UniqueConstraint(fields=["service", "key"], name="unique_service_field_key")]


class SLAPolicy(models.Model):
    department = models.ForeignKey(Department, on_delete=models.CASCADE, related_name="sla_policies")
    warning_after_percent = models.PositiveSmallIntegerField(default=75)
    escalation_after_percent = models.PositiveSmallIntegerField(default=100)
    escalation_role = models.CharField(max_length=24, default="department_admin")
    is_active = models.BooleanField(default=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["department"], name="unique_department_sla_policy")
        ]
