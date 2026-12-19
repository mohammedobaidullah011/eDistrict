from django.contrib import admin

from .models import Document


@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    list_display = ["application", "field_key", "version", "verification_status", "uploaded_by", "created_at"]
    list_filter = ["verification_status", "created_at"]
    exclude = ["file"]
    readonly_fields = ["application", "field_key", "original_name", "version", "uploaded_by", "created_at"]
    fields = readonly_fields + ["verification_status", "verification_note", "verified_by", "verified_at"]
