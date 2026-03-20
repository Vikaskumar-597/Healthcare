from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import HospitalViewSet, BedViewSet, DoctorViewSet, BedBookingViewSet
from .emergency import emergency_sos

router = DefaultRouter()
router.register("hospitals", HospitalViewSet, basename="hospital")
router.register("beds", BedViewSet, basename="bed")
router.register("bed-bookings", BedBookingViewSet, basename="bed-booking")
router.register("doctors", DoctorViewSet, basename="doctor")

urlpatterns = [
    path("sos/", emergency_sos, name="emergency-sos"),
    path("hospitals/", HospitalViewSet.as_view({"get": "list", "post": "create"}), name="hospital-list-create"),
    path("beds/<int:pk>/update_beds/", BedViewSet.as_view({"patch": "update_beds"}), name="bed-update"),
    path("", include(router.urls)),
]
