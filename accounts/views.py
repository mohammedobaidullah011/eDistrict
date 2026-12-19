from rest_framework import generics, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenBlacklistView, TokenObtainPairView, TokenRefreshView
from drf_spectacular.utils import extend_schema, extend_schema_view

from common.permissions import IsActiveAccount
from common.services import write_audit
from .models import User
from .serializers import EmailTokenSerializer, RegistrationSerializer, UserSerializer


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegistrationSerializer
    permission_classes = [permissions.AllowAny]
    throttle_scope = "anon"

    def perform_create(self, serializer):
        user = serializer.save()
        write_audit(user, "account.registered", user, request=self.request)


class LoginView(TokenObtainPairView):
    serializer_class = EmailTokenSerializer
    permission_classes = [permissions.AllowAny]
    throttle_scope = "anon"


class RefreshView(TokenRefreshView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = "anon"


class LogoutView(TokenBlacklistView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = "anon"


@extend_schema_view(
    get=extend_schema(responses=UserSerializer),
    patch=extend_schema(request=UserSerializer, responses=UserSerializer),
)
class MeView(APIView):
    permission_classes = [IsActiveAccount]

    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        serializer = UserSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        write_audit(request.user, "profile.updated", request.user, request=request)
        return Response(serializer.data)
