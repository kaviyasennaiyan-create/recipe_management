from rest_framework.permissions import SAFE_METHODS, BasePermission


class IsRecipeOwnerOrReadOnly(BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True

        if request.method == "DELETE" and request.user.is_staff:
            return True

        return obj.created_by_id == request.user.id