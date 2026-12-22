from django.contrib import admin

from .models import (
    Department, DevelopmentBlock, District, FormField, RuralLocalBody,
    Service, SLAPolicy, State, SubDistrict, UrbanLocalBody, UrbanWardCoverage, Village, Ward,
)


class DistrictAdmin(admin.ModelAdmin):
    list_display = ("name", "code", "lgd_code", "state_name", "is_active")
    list_filter = ("state_name", "is_active")
    search_fields = ("name", "code", "lgd_code")
    list_per_page = 50


class LGDAdmin(admin.ModelAdmin):
    list_per_page = 50
    ordering = ("name",)


class SubDistrictAdmin(LGDAdmin):
    list_display = ("name", "district", "code", "lgd_code", "lgd_version", "is_active")
    list_filter = ("district", "is_active")
    search_fields = ("name", "lgd_code", "district__name")


class BlockAdmin(LGDAdmin):
    list_display = ("name", "district", "code", "lgd_code", "lgd_version", "is_active")
    list_filter = ("district", "is_active")
    search_fields = ("name", "lgd_code", "district__name")


class VillageAdmin(LGDAdmin):
    list_display = ("name", "district", "subdistrict", "lgd_code", "status", "is_active")
    list_filter = ("district", "status", "is_active")
    search_fields = ("name", "lgd_code", "district__name", "subdistrict__name")


class RuralLocalBodyAdmin(LGDAdmin):
    list_display = ("name", "level", "district", "parent_local_body", "lgd_code", "is_active")
    list_filter = ("level", "district", "is_active")
    search_fields = ("name", "lgd_code", "district__name")


class UrbanLocalBodyAdmin(LGDAdmin):
    list_display = ("name", "level", "lgd_code", "is_active")
    list_filter = ("level", "districts", "is_active")
    search_fields = ("name", "lgd_code", "districts__name")


class WardAdmin(LGDAdmin):
    list_display = ("name", "number", "rural_local_body", "urban_local_body", "lgd_code", "is_active")
    list_filter = ("is_active",)
    search_fields = ("name", "lgd_code", "rural_local_body__name", "urban_local_body__name")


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


admin.site.register([Department, FormField, SLAPolicy, State])
admin.site.register(SubDistrict, SubDistrictAdmin)
admin.site.register(DevelopmentBlock, BlockAdmin)
admin.site.register(Village, VillageAdmin)
admin.site.register(RuralLocalBody, RuralLocalBodyAdmin)
admin.site.register(UrbanLocalBody, UrbanLocalBodyAdmin)
admin.site.register(Ward, WardAdmin)
admin.site.register(UrbanWardCoverage)
admin.site.register(District, DistrictAdmin)
