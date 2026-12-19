from django.conf import settings
from django.contrib import admin
from django.urls import include, path, re_path
from django.views.generic import RedirectView
from django.views.static import serve
from drf_spectacular.views import SpectacularAPIView, SpectacularRedocView, SpectacularSwaggerView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/", include("accounts.urls")),
    path("api/v1/", include("catalog.urls")),
    path("api/v1/", include("applications.urls")),
    path("api/v1/", include("documents.urls")),
    path("api/v1/", include("certificates.urls")),
    path("api/v1/", include("grievances.urls")),
    path("api/v1/", include("notifications.urls")),
    path("api/v1/", include("audit.urls")),
    path("api/v1/", include("content.urls")),
    path("api/v1/", include("analytics.urls")),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/redoc/", SpectacularRedocView.as_view(url_name="schema"), name="redoc"),
]

if settings.DEBUG:
    urlpatterns += [
        path("", RedirectView.as_view(url="/index.html", permanent=False)),
        re_path(
            r"^(?!admin/|api/|static/)(?P<path>.+)$",
            serve,
            {"document_root": str(settings.BASE_DIR / "frontend"), "show_indexes": False},
        ),
    ]
