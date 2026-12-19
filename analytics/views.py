import csv
from datetime import datetime, time, timedelta

from django.db import connection
from django.db.models import Avg, Count, ExpressionWrapper, F, DurationField
from django.http import StreamingHttpResponse
from django.utils import timezone
from django.utils.dateparse import parse_date
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema

from applications.models import Application
from common.permissions import IsActiveAccount, IsAdminRole, visible_applications
from common.schema import AnalyticsSummarySerializer


def analytics_queryset(request):
    queryset = visible_applications(
        request.user, Application.objects.select_related("service", "department", "district")
    )
    start = request.query_params.get("start")
    end = request.query_params.get("end")
    if start:
        parsed = parse_date(start)
        if not parsed:
            raise ValidationError({"start": "Use YYYY-MM-DD."})
        queryset = queryset.filter(created_at__gte=timezone.make_aware(datetime.combine(parsed, time.min)))
    if end:
        parsed = parse_date(end)
        if not parsed:
            raise ValidationError({"end": "Use YYYY-MM-DD."})
        queryset = queryset.filter(created_at__lt=timezone.make_aware(datetime.combine(parsed + timedelta(days=1), time.min)))
    if request.query_params.get("service"):
        queryset = queryset.filter(service_id=request.query_params["service"])
    if request.query_params.get("district"):
        queryset = queryset.filter(district_id=request.query_params["district"])
    return queryset


class AnalyticsSummaryView(APIView):
    permission_classes = [IsActiveAccount, IsAdminRole]

    @extend_schema(responses=AnalyticsSummarySerializer)
    def get(self, request):
        queryset = analytics_queryset(request)
        status_counts = {row["status"]: row["count"] for row in queryset.values("status").annotate(count=Count("id"))}
        complete = queryset.filter(completed_at__isnull=False)
        turnaround = complete.filter(submitted_at__isnull=False)
        if connection.vendor == "sqlite":
            durations = [
                (completed_at - submitted_at).total_seconds()
                for submitted_at, completed_at in turnaround.values_list("submitted_at", "completed_at").iterator()
            ]
            average_seconds = sum(durations) / len(durations) if durations else None
        else:
            avg_duration = turnaround.aggregate(value=Avg(ExpressionWrapper(
                F("completed_at") - F("submitted_at"), output_field=DurationField()
            )))["value"]
            average_seconds = avg_duration.total_seconds() if avg_duration else None
        total = queryset.count()
        on_time = complete.filter(due_at__gte=F("completed_at")).count()
        return Response({
            "total_applications": total,
            "by_status": status_counts,
            "pending": queryset.filter(status__in=[
                Application.Status.SUBMITTED, Application.Status.ASSIGNED,
                Application.Status.UNDER_REVIEW, Application.Status.CORRECTION,
                Application.Status.RESUBMITTED,
            ]).count(),
            "completed": complete.count(),
            "on_time_completed": on_time,
            "on_time_rate_percent": round(on_time * 100 / complete.count(), 2) if complete.exists() else None,
            "average_turnaround_seconds": round(average_seconds, 2) if average_seconds is not None else None,
            "by_service": list(queryset.values("service_id", "service__name").annotate(count=Count("id")).order_by("-count")),
            "by_department": list(queryset.values("department_id", "department__name").annotate(count=Count("id")).order_by("-count")),
        })


class Echo:
    def write(self, value):
        return value


class AnalyticsCSVView(APIView):
    permission_classes = [IsActiveAccount, IsAdminRole]

    @extend_schema(responses=OpenApiTypes.BINARY)
    def get(self, request):
        queryset = analytics_queryset(request).order_by("created_at")
        rows = queryset.values_list(
            "reference", "service__name", "department__name", "district__name",
            "status", "created_at", "submitted_at", "due_at", "completed_at",
        ).iterator(chunk_size=1000)

        def lines():
            writer = csv.writer(Echo())
            yield writer.writerow(["reference", "service", "department", "district", "status",
                                   "created_at", "submitted_at", "due_at", "completed_at"])
            for row in rows:
                yield writer.writerow([value.isoformat() if hasattr(value, "isoformat") else value for value in row])

        response = StreamingHttpResponse(lines(), content_type="text/csv; charset=utf-8")
        response["Content-Disposition"] = 'attachment; filename="applications.csv"'
        response["Cache-Control"] = "private, no-store"
        return response
