from rest_framework import serializers

from .models import Announcement, FAQ


class FAQSerializer(serializers.ModelSerializer):
    class Meta:
        model = FAQ
        fields = ["id", "question", "answer", "category", "order", "is_published", "updated_at"]
        read_only_fields = ["id", "updated_at"]


class AnnouncementSerializer(serializers.ModelSerializer):
    class Meta:
        model = Announcement
        fields = ["id", "title", "body", "starts_at", "ends_at", "is_published", "created_at"]
        read_only_fields = ["id", "created_at", "created_by"]
