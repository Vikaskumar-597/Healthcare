from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.decorators import api_view, permission_classes
from rest_framework import status
from .models import TriageSubmission
from .serializers import TriageSubmitSerializer, TriageSubmissionSerializer
import heapq


class TriageViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class = TriageSubmissionSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role in ("ADMIN", "DOCTOR"):
            return TriageSubmission.objects.all()
        return TriageSubmission.objects.filter(patient=user)

    def get_serializer_class(self):
        if self.action == "create":
            return TriageSubmitSerializer
        return TriageSubmissionSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        instance = serializer.save()
        output_serializer = TriageSubmissionSerializer(instance)
        return Response(output_serializer.data, status=status.HTTP_201_CREATED)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def priority_queue(request):
    """Return patients sorted by priority score (highest first) using a max-heap."""
    user = request.user
    if user.role in ("ADMIN", "DOCTOR"):
        submissions = TriageSubmission.objects.filter(status="waiting").values(
            "id", "patient_name", "patient_age", "patient_gender",
            "symptoms", "urgency", "score", "suggested_department", "created_at"
        )
    else:
        submissions = TriageSubmission.objects.filter(
            patient=user, status="waiting"
        ).values(
            "id", "patient_name", "patient_age", "patient_gender",
            "symptoms", "urgency", "score", "suggested_department", "created_at"
        )

    # Build max-heap using negative score
    heap = []
    for s in submissions:
        heapq.heappush(heap, (-s["score"], s["created_at"].isoformat(), s))

    sorted_queue = []
    position = 1
    while heap:
        _, _, item = heapq.heappop(heap)
        item["queue_position"] = position
        sorted_queue.append(item)
        position += 1

    return Response({"queue": sorted_queue, "total": len(sorted_queue)})
