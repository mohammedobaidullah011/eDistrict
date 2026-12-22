import re

from rest_framework import serializers

from .models import (
    Department, DevelopmentBlock, District, FormField, RuralLocalBody,
    Service, SLAPolicy, State, SubDistrict,     UrbanLocalBody, UrbanWardCoverage, Village, Ward,
)


class StateSerializer(serializers.ModelSerializer):
    class Meta:
        model = State
        fields = ["id", "name", "name_local", "lgd_code", "state_type", "is_active"]


class DistrictSerializer(serializers.ModelSerializer):
    class Meta:
        model = District
        fields = [
            "id", "name", "name_local", "code", "lgd_code", "lgd_version",
            "census2001_code", "census2011_code", "state", "state_name", "is_active",
        ]


class SubDistrictSerializer(serializers.ModelSerializer):
    class Meta:
        model = SubDistrict
        fields = [
            "id", "district", "name", "name_local", "code", "lgd_code",
            "lgd_version", "census2001_code", "census2011_code", "is_active",
        ]


class DevelopmentBlockSerializer(serializers.ModelSerializer):
    class Meta:
        model = DevelopmentBlock
        fields = [
            "id", "district", "subdistrict", "name", "name_local", "code",
            "lgd_code", "lgd_version", "is_active",
        ]


class VillageSerializer(serializers.ModelSerializer):
    class Meta:
        model = Village
        fields = [
            "id", "district", "subdistrict", "development_block", "rural_local_body",
            "name", "name_local", "code", "lgd_code", "lgd_version", "status",
            "census2001_code", "census2011_code", "remark", "census_code", "village_type",
            "is_active",
        ]


class RuralLocalBodySerializer(serializers.ModelSerializer):
    class Meta:
        model = RuralLocalBody
        fields = [
            "id", "district", "development_block", "parent_local_body", "name",
            "name_local", "code", "lgd_code", "lgd_version", "body_type_code",
            "body_type_name", "level", "is_active",
        ]


class UrbanLocalBodySerializer(serializers.ModelSerializer):
    class Meta:
        model = UrbanLocalBody
        fields = [
            "id", "districts", "name", "name_local", "code", "lgd_code",
            "lgd_version", "body_type_code", "body_type_name", "census2001_code",
            "census2011_code", "level", "is_active",
        ]


class UrbanWardCoverageSerializer(serializers.ModelSerializer):
    class Meta:
        model = UrbanWardCoverage
        fields = ["id", "ward", "district", "subdistrict"]


class WardSerializer(serializers.ModelSerializer):
    class Meta:
        model = Ward
        fields = ["id", "rural_local_body", "urban_local_body", "name",
                  "name_local", "number", "code", "lgd_code", "is_active"]


class DepartmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Department
        fields = ["id", "name", "code", "description", "is_active", "created_at"]
        read_only_fields = ["id", "created_at"]


class FormFieldSerializer(serializers.ModelSerializer):
    class Meta:
        model = FormField
        fields = ["id", "key", "label", "field_type", "required", "order", "options", "validation_rules", "visibility_rules"]
        read_only_fields = ["id"]

    def validate_options(self, value):
        if not isinstance(value, list):
            raise serializers.ValidationError("Options must be a list.")
        return value

    def validate_validation_rules(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError("Validation rules must be an object.")
        allowed = {"min", "max", "min_length", "max_length", "pattern"}
        unknown = set(value) - allowed
        if unknown:
            raise serializers.ValidationError({"unsupported": sorted(unknown)})
        for key in ("min", "max"):
            if key in value and (isinstance(value[key], bool) or not isinstance(value[key], (int, float))):
                raise serializers.ValidationError({key: "Must be numeric."})
        for key in ("min_length", "max_length"):
            if key in value and (not isinstance(value[key], int) or value[key] < 0):
                raise serializers.ValidationError({key: "Must be a non-negative integer."})
        if value.get("min") is not None and value.get("max") is not None and value["min"] > value["max"]:
            raise serializers.ValidationError("min cannot be greater than max.")
        if value.get("min_length") is not None and value.get("max_length") is not None:
            if value["min_length"] > value["max_length"]:
                raise serializers.ValidationError("min_length cannot be greater than max_length.")
        if "pattern" in value:
            if not isinstance(value["pattern"], str) or len(value["pattern"]) > 256:
                raise serializers.ValidationError({"pattern": "Pattern must be a string of at most 256 characters."})
            try:
                re.compile(value["pattern"])
            except re.error:
                raise serializers.ValidationError({"pattern": "Invalid regular expression."})
        return value

    def validate_visibility_rules(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError("Visibility rules must be an object.")
        if value and set(value) != {"field", "equals"}:
            raise serializers.ValidationError("Use a field and equals condition.")
        return value


class ServiceSerializer(serializers.ModelSerializer):
    department_name = serializers.CharField(source="department.name", read_only=True)
    form_fields = FormFieldSerializer(many=True, read_only=True)

    class Meta:
        model = Service
        fields = ["id", "name", "slug", "description", "department", "department_name", "districts", "fee",
                  "sla_working_days", "eligibility_rules", "application_procedure", "availability",
                  "fee_description", "processing_time_description", "required_documents",
                  "source_research_date", "eligibility_questions", "eligibility_guidance",
                  "issuing_authority", "official_source_url", "is_active", "form_fields",
                  "created_at", "updated_at"]
        read_only_fields = ["id", "created_at", "updated_at", "created_by"]

    def validate_sla_working_days(self, value):
        if not 1 <= value <= 365:
            raise serializers.ValidationError("SLA must be between 1 and 365 working days.")
        return value

    def validate_eligibility_rules(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError("Eligibility rules must be an object.")
        conditions = value.get("required_equals", [])
        if not isinstance(conditions, list):
            raise serializers.ValidationError({"required_equals": "Must be a list."})
        for condition in conditions:
            if not isinstance(condition, dict) or not condition.get("field") or "value" not in condition:
                raise serializers.ValidationError({"required_equals": "Each rule needs a field and value."})
            if "message" in condition and not isinstance(condition["message"], str):
                raise serializers.ValidationError({"required_equals": "Rule messages must be text."})
        if set(value) - {"required_equals"}:
            raise serializers.ValidationError({"unsupported": "Unknown eligibility rule."})
        return value

    def validate_eligibility_questions(self, value):
        if not isinstance(value, list) or any(not isinstance(item, str) or not item.strip() for item in value):
            raise serializers.ValidationError("Eligibility questions must be a list of non-empty strings.")
        return value

    def validate_eligibility_guidance(self, value):
        if not isinstance(value, list) or any(not isinstance(item, str) or not item.strip() for item in value):
            raise serializers.ValidationError("Eligibility guidance must be a list of non-empty strings.")
        return value


class SLAPolicySerializer(serializers.ModelSerializer):
    class Meta:
        model = SLAPolicy
        fields = ["id", "department", "warning_after_percent", "escalation_after_percent",
                  "escalation_role", "is_active"]
        read_only_fields = ["id"]

    def validate(self, attrs):
        warning = attrs.get("warning_after_percent", getattr(self.instance, "warning_after_percent", 75))
        escalation = attrs.get("escalation_after_percent", getattr(self.instance, "escalation_after_percent", 100))
        role = attrs.get("escalation_role", getattr(self.instance, "escalation_role", "department_admin"))
        if not 1 <= warning <= 99 or not 1 <= escalation <= 100 or escalation < warning:
            raise serializers.ValidationError("Escalation must be >= warning; percentages must be between 1 and 100.")
        if role not in {"department_admin", "district_admin", "super_admin"}:
            raise serializers.ValidationError({"escalation_role": "Choose an administrative role."})
        return attrs
