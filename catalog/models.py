from django.conf import settings
from django.db import models
from django.utils.text import slugify


class State(models.Model):
    name = models.CharField(max_length=120, unique=True)
    name_local = models.CharField(max_length=120, blank=True)
    lgd_code = models.CharField(max_length=20, unique=True)
    state_type = models.CharField(max_length=16, default="state")
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]
        db_table = "catalog_lgdstate"

    def __str__(self):
        return self.name


class District(models.Model):
    name = models.CharField(max_length=120, unique=True)
    code = models.SlugField(max_length=24, unique=True)
    lgd_code = models.CharField(max_length=20, null=True, blank=True, unique=True)
    lgd_version = models.CharField(max_length=20, blank=True)
    name_local = models.CharField(max_length=160, blank=True)
    census2001_code = models.CharField(max_length=20, blank=True)
    census2011_code = models.CharField(max_length=20, blank=True)
    state_name = models.CharField(max_length=120, blank=True)
    state = models.ForeignKey(State, null=True, blank=True, on_delete=models.PROTECT, related_name="districts")
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.name


class SubDistrict(models.Model):
    district = models.ForeignKey(District, on_delete=models.PROTECT, related_name="subdistricts")
    name = models.CharField(max_length=160)
    code = models.SlugField(max_length=32)
    lgd_code = models.CharField(max_length=20, unique=True)
    lgd_version = models.CharField(max_length=20, blank=True)
    name_local = models.CharField(max_length=160, blank=True)
    census2001_code = models.CharField(max_length=20, blank=True)
    census2011_code = models.CharField(max_length=20, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]
        constraints = [models.UniqueConstraint(fields=["district", "code"], name="unique_subdistrict_code")]

    def __str__(self):
        return self.name


class DevelopmentBlock(models.Model):
    district = models.ForeignKey(District, on_delete=models.PROTECT, related_name="development_blocks")
    subdistrict = models.ForeignKey(SubDistrict, null=True, blank=True, on_delete=models.PROTECT, related_name="development_blocks")
    name = models.CharField(max_length=160)
    code = models.SlugField(max_length=32)
    lgd_code = models.CharField(max_length=20, unique=True)
    lgd_version = models.CharField(max_length=20, blank=True)
    name_local = models.CharField(max_length=160, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class Village(models.Model):
    district = models.ForeignKey(District, on_delete=models.PROTECT, related_name="villages")
    subdistrict = models.ForeignKey(SubDistrict, null=True, blank=True, on_delete=models.PROTECT, related_name="villages", db_column="sub_district_id")
    development_block = models.ForeignKey(DevelopmentBlock, null=True, blank=True, on_delete=models.PROTECT, related_name="villages")
    name = models.CharField(max_length=200)
    code = models.SlugField(max_length=32)
    lgd_code = models.CharField(max_length=20, unique=True)
    lgd_version = models.CharField(max_length=20, blank=True)
    name_local = models.CharField(max_length=200, blank=True)
    status = models.CharField(max_length=40, blank=True)
    census2001_code = models.CharField(max_length=20, blank=True)
    census2011_code = models.CharField(max_length=20, blank=True)
    census_code = models.CharField(max_length=20, blank=True)
    village_type = models.CharField(max_length=24, default="rural")
    remark = models.TextField(blank=True)
    rural_local_body = models.ForeignKey(
        "catalog.RuralLocalBody", null=True, blank=True, on_delete=models.PROTECT, related_name="villages"
    )
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class RuralLocalBody(models.Model):
    district = models.ForeignKey(District, on_delete=models.PROTECT, related_name="rural_local_bodies")
    development_block = models.ForeignKey(DevelopmentBlock, null=True, blank=True, on_delete=models.PROTECT, related_name="rural_local_bodies")
    name = models.CharField(max_length=200)
    code = models.SlugField(max_length=32)
    lgd_code = models.CharField(max_length=20, unique=True)
    lgd_version = models.CharField(max_length=20, blank=True)
    body_type_code = models.CharField(max_length=20, blank=True)
    body_type_name = models.CharField(max_length=80, blank=True)
    name_local = models.CharField(max_length=200, blank=True)
    parent_local_body = models.ForeignKey(
        "self", null=True, blank=True, on_delete=models.PROTECT, related_name="child_bodies"
    )
    level = models.CharField(max_length=24, choices=[
        ("district_panchayat", "District Panchayat"),
        ("block_panchayat", "Block Panchayat"),
        ("gram_panchayat", "Village Panchayat"),
        ("other", "Other"),
    ])
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["level", "name"]

    def __str__(self):
        return self.name


class UrbanLocalBody(models.Model):
    districts = models.ManyToManyField(District, blank=True, related_name="urban_local_bodies")
    name = models.CharField(max_length=200)
    code = models.SlugField(max_length=32)
    lgd_code = models.CharField(max_length=20, unique=True)
    lgd_version = models.CharField(max_length=20, blank=True)
    body_type_code = models.CharField(max_length=20, blank=True)
    body_type_name = models.CharField(max_length=80, blank=True)
    name_local = models.CharField(max_length=200, blank=True)
    census2001_code = models.CharField(max_length=20, blank=True)
    census2011_code = models.CharField(max_length=20, blank=True)
    level = models.CharField(max_length=24, choices=[
        ("municipal_corporation", "Municipal Corporation"),
        ("municipality", "Municipality"),
        ("town_panchayat", "Town Panchayat"),
        ("other", "Other"),
    ])
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["level", "name"]

    def __str__(self):
        return self.name


class Ward(models.Model):
    rural_local_body = models.ForeignKey(RuralLocalBody, null=True, blank=True, on_delete=models.PROTECT, related_name="wards")
    urban_local_body = models.ForeignKey(UrbanLocalBody, null=True, blank=True, on_delete=models.PROTECT, related_name="wards")
    name = models.CharField(max_length=255)
    number = models.CharField(max_length=20, blank=True)
    code = models.SlugField(max_length=32)
    lgd_code = models.CharField(max_length=20)
    name_local = models.CharField(max_length=160, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["number", "name"]
        constraints = [
            models.CheckConstraint(
                condition=(
                    models.Q(rural_local_body__isnull=False, urban_local_body__isnull=True)
                    | models.Q(rural_local_body__isnull=True, urban_local_body__isnull=False)
                ),
                name="ward_has_exactly_one_local_body",
            )
        ]

    def __str__(self):
        return self.name


class UrbanWardCoverage(models.Model):
    ward = models.ForeignKey(Ward, on_delete=models.CASCADE, related_name="urban_coverage")
    district = models.ForeignKey(District, on_delete=models.PROTECT, related_name="urban_ward_coverage")
    subdistrict = models.ForeignKey(
        SubDistrict, null=True, blank=True, on_delete=models.PROTECT, related_name="urban_ward_coverage"
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["ward", "district", "subdistrict"], name="unique_urban_ward_coverage"
            )
        ]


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
    application_procedure = models.TextField(blank=True)
    availability = models.CharField(max_length=32, blank=True)
    fee_description = models.CharField(max_length=255, blank=True)
    processing_time_description = models.CharField(max_length=255, blank=True)
    required_documents = models.JSONField(default=list, blank=True)
    source_research_date = models.DateField(null=True, blank=True)
    eligibility_questions = models.JSONField(default=list, blank=True)
    eligibility_guidance = models.JSONField(default=list, blank=True)
    issuing_authority = models.CharField(max_length=200, blank=True, db_column="responsible_authority")
    official_source_url = models.URLField(max_length=200, blank=True)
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
