from rest_framework import serializers
from drf_spectacular.utils import inline_serializer


def paginated_response(name, item_serializer):
    return inline_serializer(name, fields={
        "count": serializers.IntegerField(),
        "next": serializers.URLField(allow_null=True),
        "previous": serializers.URLField(allow_null=True),
        "results": item_serializer(many=True),
    })


class DraftCreateInputSerializer(serializers.Serializer):
    service_id = serializers.IntegerField()
    form_data = serializers.DictField(required=False)


class OfficerActionInputSerializer(serializers.Serializer):
    assignee_id = serializers.IntegerField(required=False)
    reason = serializers.CharField(required=False, allow_blank=True)
    note = serializers.CharField(required=False, allow_blank=True)


class DocumentUploadInputSerializer(serializers.Serializer):
    application = serializers.IntegerField()
    field_key = serializers.CharField()
    file = serializers.FileField()


class DocumentVerificationInputSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=["verified", "rejected", "correction"])
    note = serializers.CharField(required=False, allow_blank=True)


class CertificateIssueOutputSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    serial_number = serializers.CharField()
    download = serializers.URLField()
    demo = serializers.BooleanField()


class CertificateVerificationOutputSerializer(serializers.Serializer):
    valid = serializers.BooleanField()
    demo = serializers.BooleanField(required=False)
    disclaimer = serializers.CharField(required=False)
    serial_number = serializers.CharField(required=False)
    service = serializers.CharField(required=False)
    reference = serializers.CharField(required=False)
    issued_at = serializers.DateTimeField(required=False)


class AnalyticsSummarySerializer(serializers.Serializer):
    total_applications = serializers.IntegerField()
    by_status = serializers.DictField(child=serializers.IntegerField())
    pending = serializers.IntegerField()
    completed = serializers.IntegerField()
    on_time_completed = serializers.IntegerField()
    on_time_rate_percent = serializers.FloatField(allow_null=True)
    average_turnaround_seconds = serializers.FloatField(allow_null=True)
    by_service = serializers.ListField(child=serializers.DictField())
    by_department = serializers.ListField(child=serializers.DictField())


class UpdatedCountSerializer(serializers.Serializer):
    updated = serializers.IntegerField()
