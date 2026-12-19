from rest_framework import serializers
from django.contrib.auth import password_validation

from .models import User


class AdminUserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=True, validators=[password_validation.validate_password])

    class Meta:
        model = User
        fields = ["id", "email", "first_name", "last_name", "phone_number", "role",
                  "district", "department", "is_active", "is_suspended", "password"]
        read_only_fields = ["id"]

    def create(self, validated_data):
        password = validated_data.pop("password")
        role = validated_data.get("role", User.Role.CITIZEN)
        validated_data["is_staff"] = role != User.Role.CITIZEN
        validated_data["is_superuser"] = role == User.Role.SUPER_ADMIN
        return User.objects.create_user(password=password, **validated_data)

    def update(self, instance, validated_data):
        role = validated_data.get("role", instance.role)
        instance.is_staff = role != User.Role.CITIZEN
        instance.is_superuser = role == User.Role.SUPER_ADMIN
        return super().update(instance, validated_data)

    def validate(self, attrs):
        request = self.context["request"]
        role = attrs.get("role", self.instance.role if self.instance else User.Role.CITIZEN)
        department_id = attrs.get("department", getattr(self.instance, "department", None))
        if hasattr(department_id, "id"):
            department_id = department_id.id
        if request.user.role != "super_admin":
            if role == User.Role.SUPER_ADMIN:
                raise serializers.ValidationError({"role": "Only a super admin may grant this role."})
            if request.user.role == "department_admin":
                if role not in {User.Role.CITIZEN, User.Role.OFFICER, User.Role.DEPARTMENT_ADMIN}:
                    raise serializers.ValidationError({"role": "You may not grant a role outside your department."})
                if department_id != request.user.department_id:
                    raise serializers.ValidationError({"department": "You may only manage users in your department."})
                district = attrs.get("district", getattr(self.instance, "district", None))
                if request.user.district_id and getattr(district, "id", district) != request.user.district_id:
                    raise serializers.ValidationError({"district": "You may only manage users in your district."})
            if request.user.role == "district_admin":
                if role not in {User.Role.CITIZEN, User.Role.OFFICER}:
                    raise serializers.ValidationError({"role": "District admins may only grant citizen or officer roles."})
                district = attrs.get("district", getattr(self.instance, "district", None))
                if getattr(district, "id", district) != request.user.district_id:
                    raise serializers.ValidationError({"district": "You may only manage users in your district."})
                if role == User.Role.OFFICER and not department_id:
                    raise serializers.ValidationError({"department": "An officer must belong to a department."})
        return attrs
