from django.urls import path

from .views import (
    ApplicationDetailView, ApplicationHistoryView, ApplicationListView, ApproveApplicationView,
    ApplicationHistoryListView, AssignApplicationView, CorrectionApplicationView, DraftListCreateView, ForwardApplicationView,
    OfficerQueueView, RejectApplicationView, SubmitApplicationView, WithdrawApplicationView,
)

urlpatterns = [
    path("applications/", ApplicationListView.as_view(), name="application-list"),
    path("applications/history/", ApplicationHistoryListView.as_view(), name="application-history-list"),
    path("applications/drafts/", DraftListCreateView.as_view(), name="application-drafts"),
    path("applications/<int:pk>/", ApplicationDetailView.as_view(), name="application-detail"),
    path("applications/<int:pk>/submit/", SubmitApplicationView.as_view(), name="application-submit"),
    path("applications/<int:pk>/withdraw/", WithdrawApplicationView.as_view(), name="application-withdraw"),
    path("applications/<int:pk>/history/", ApplicationHistoryView.as_view(), name="application-event-history"),
    path("officer/applications/", OfficerQueueView.as_view(), name="officer-queue"),
    path("officer/applications/<int:pk>/assign/", AssignApplicationView.as_view(), name="officer-assign"),
    path("officer/applications/<int:pk>/forward/", ForwardApplicationView.as_view(), name="officer-forward"),
    path("officer/applications/<int:pk>/correction/", CorrectionApplicationView.as_view(), name="officer-correction"),
    path("officer/applications/<int:pk>/approve/", ApproveApplicationView.as_view(), name="officer-approve"),
    path("officer/applications/<int:pk>/reject/", RejectApplicationView.as_view(), name="officer-reject"),
]
