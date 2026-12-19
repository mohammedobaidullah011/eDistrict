from rest_framework import serializers

from .models import Grievance


class GrievanceSerializer(serializers.ModelSerializer):
    citizen_email = serializers.EmailField(source="citizen.email", read_only=True)
    class Meta:
        model = Grievance
        fields = ["id", "reference", "citizen", "citizen_email", "application", "department", "subject",
                  "description", "status", "assigned_to", "resolution", "created_at", "updated_at"]
        read_only_fields = ["id", "reference", "citizen", "citizen_email", "application", "department",
                            "status", "assigned_to", "resolution", "created_at", "updated_at"]
