from django.contrib import admin

from .models import Department, District, FormField, Service, SLAPolicy


class FormFieldInline(admin.TabularInline):
    model = FormField
    extra = 1
    fields = (
        "key",
        "label",
        "field_type",
        "required",
        "order",
        "options",
        "validation_rules",
        "visibility_rules",
    )


@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):
    list_display = ("name", "department", "fee", "sla_working_days", "is_active")
    list_filter = ("is_active", "department", "districts")
    search_fields = ("name", "slug", "department__name")
    prepopulated_fields = {"slug": ("name",)}
    inlines = (FormFieldInline,)


admin.site.register([Department, District, FormField, SLAPolicy])
