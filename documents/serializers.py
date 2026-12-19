from rest_framework import serializers

from .models import Document


class DocumentSerializer(serializers.ModelSerializer):
    download = serializers.HyperlinkedIdentityField(view_name="document-download", lookup_field="pk")

    class Meta:
        model = Document
        fields = ["id", "application", "field_key", "original_name", "version", "verification_status",
                  "verification_note", "created_at", "download"]
        read_only_fields = fields
