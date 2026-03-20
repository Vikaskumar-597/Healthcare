from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import TriageViewSet, priority_queue

router = DefaultRouter()
router.register("", TriageViewSet, basename="triage")

urlpatterns = [
    path("queue/", priority_queue, name="priority-queue"),
    path("", include(router.urls)),
]
