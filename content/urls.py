from django.urls import path

from .views import (
    AnnouncementAdminDetailView, AnnouncementAdminListCreateView, AnnouncementListView,
    FAQAdminDetailView, FAQAdminListCreateView, FAQListView,
)

urlpatterns = [
    path("faqs/", FAQListView.as_view(), name="faq-list"),
    path("announcements/", AnnouncementListView.as_view(), name="announcement-list"),
    path("admin/faqs/", FAQAdminListCreateView.as_view(), name="admin-faq-list"),
    path("admin/faqs/<int:pk>/", FAQAdminDetailView.as_view(), name="admin-faq-detail"),
    path("admin/announcements/", AnnouncementAdminListCreateView.as_view(), name="admin-announcement-list"),
    path("admin/announcements/<int:pk>/", AnnouncementAdminDetailView.as_view(), name="admin-announcement-detail"),
]
