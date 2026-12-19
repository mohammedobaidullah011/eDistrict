from django.utils import timezone
from rest_framework import generics

from common.permissions import IsActiveAccount, IsAdminRole, IsPublicOrAuthenticated
from common.services import write_audit
from .models import Announcement, FAQ
from .serializers import AnnouncementSerializer, FAQSerializer


class FAQListView(generics.ListAPIView):
    serializer_class = FAQSerializer
    permission_classes = [IsPublicOrAuthenticated]
    search_fields = ["question", "answer", "category"]

    def get_queryset(self):
        if self.request.user.is_authenticated and self.request.user.role in {"department_admin", "district_admin", "super_admin"}:
            return FAQ.objects.all()
        return FAQ.objects.filter(is_published=True)


class FAQAdminListCreateView(generics.ListCreateAPIView):
    serializer_class = FAQSerializer
    permission_classes = [IsActiveAccount, IsAdminRole]
    queryset = FAQ.objects.all()

    def perform_create(self, serializer):
        faq = serializer.save()
        write_audit(self.request.user, "faq.created", faq, request=self.request)


class FAQAdminDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = FAQSerializer
    permission_classes = [IsActiveAccount, IsAdminRole]
    queryset = FAQ.objects.all()

    def perform_update(self, serializer):
        faq = serializer.save()
        write_audit(self.request.user, "faq.updated", faq, request=self.request)

    def perform_destroy(self, instance):
        write_audit(self.request.user, "faq.deleted", instance, request=self.request)
        instance.delete()


class AnnouncementListView(generics.ListAPIView):
    serializer_class = AnnouncementSerializer
    permission_classes = [IsPublicOrAuthenticated]

    def get_queryset(self):
        now = timezone.now()
        queryset = Announcement.objects.filter(is_published=True, starts_at__lte=now)
        return queryset.filter(ends_at__isnull=True) | queryset.filter(ends_at__gte=now)


class AnnouncementAdminListCreateView(generics.ListCreateAPIView):
    serializer_class = AnnouncementSerializer
    permission_classes = [IsActiveAccount, IsAdminRole]
    queryset = Announcement.objects.all()

    def perform_create(self, serializer):
        item = serializer.save(created_by=self.request.user)
        write_audit(self.request.user, "announcement.created", item, request=self.request)


class AnnouncementAdminDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = AnnouncementSerializer
    permission_classes = [IsActiveAccount, IsAdminRole]
    queryset = Announcement.objects.all()

    def perform_update(self, serializer):
        item = serializer.save()
        write_audit(self.request.user, "announcement.updated", item, request=self.request)

    def perform_destroy(self, instance):
        write_audit(self.request.user, "announcement.deleted", instance, request=self.request)
        instance.delete()
