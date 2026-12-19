from django.contrib.auth import authenticate, password_validation
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import User


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "email", "first_name", "last_name", "phone_number", "role", "district", "department"]
        read_only_fields = ["id", "email", "role", "department"]


class RegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, validators=[password_validation.validate_password])

    class Meta:
        model = User
        fields = ["email", "password", "first_name", "last_name", "phone_number", "district"]

    def create(self, validated_data):
        return User.objects.create_user(**validated_data, role=User.Role.CITIZEN)


class EmailTokenSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["role"] = user.role
        token["department_id"] = user.department_id
        token["district_id"] = user.district_id
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        if self.user.is_suspended or not self.user.is_active:
            raise serializers.ValidationError("This account is unavailable.")
        data["user"] = UserSerializer(self.user).data
        return data
