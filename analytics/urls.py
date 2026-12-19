from django.urls import path

from .views import AnalyticsCSVView, AnalyticsSummaryView

urlpatterns = [
    path("analytics/summary/", AnalyticsSummaryView.as_view(), name="analytics-summary"),
    path("analytics/export.csv", AnalyticsCSVView.as_view(), name="analytics-export"),
]
