from rest_framework import serializers

from .models import Application, ApplicationEvent


class ApplicationSerializer(serializers.ModelSerializer):
    service_name = serializers.CharField(source="service.name", read_only=True)
    citizen_email = serializers.EmailField(source="citizen.email", read_only=True)
    assigned_to_email = serializers.EmailField(source="assigned_to.email", read_only=True, allow_null=True)
    certificate_detail = serializers.SerializerMethodField()

    class Meta:
        model = Application
        fields = ["id", "reference", "citizen", "citizen_email", "service", "service_name", "district",
                  "department", "lgd_state_code", "lgd_district_code", "lgd_subdistrict_code",
                  "lgd_village_code", "assigned_to", "assigned_to_email", "status", "form_data",
                  "submitted_at", "due_at", "completed_at", "created_at", "updated_at",
                  "certificate_detail"]
        read_only_fields = [field for field in fields if field not in {"form_data"}]

    def get_certificate_detail(self, application):
        certificate = getattr(application, "certificate", None)
        if certificate is None:
            return None
        return {
            "id": certificate.id,
            "certificate_number": certificate.serial_number,
            "verification_code": str(certificate.verification_token),
            "issued_at": certificate.issued_at,
        }


class ApplicationEventSerializer(serializers.ModelSerializer):
    actor_email = serializers.EmailField(source="actor.email", read_only=True, allow_null=True)

    class Meta:
        model = ApplicationEvent
        fields = ["id", "actor_email", "from_status", "to_status", "action", "notes", "created_at"]
