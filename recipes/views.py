
from django.contrib.auth import get_user_model
from django.db.models import Q, Count

from rest_framework import generics, permissions, status, viewsets
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError

from .models import Category, Favourite, Recipe
from .permissions import IsRecipeOwnerOrReadOnly
from .serializers import (
    CategorySerializer,
    FavouriteSerializer,
    RecipeSerializer,
    RegisterSerializer,
)


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        return Response(
            {
                "user": {
                    "id": user.id,
                    "username": user.username,
                    "email": user.email,
                },
                "access": user.access,
                "refresh": user.refresh,
            },
            status=status.HTTP_201_CREATED,
        )


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get("refresh")

        if not refresh_token:
            return Response(
                {"detail": "The refresh token is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            token = RefreshToken(refresh_token)

            if str(token["user_id"]) != str(request.user.id):
                return Response(
                    {"detail": "Token does not belong to the authenticated user."},
                    status=status.HTTP_403_FORBIDDEN,
                )

            token.blacklist()

        except TokenError:
            return Response(
                {"detail": "The refresh token is invalid or expired."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(status=status.HTTP_204_NO_CONTENT)


# Current logged-in user details
class CurrentUserView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response({
            "id": request.user.id,
            "username": request.user.username,
            "email": request.user.email,
            "is_staff": request.user.is_staff,
            "is_superuser": request.user.is_superuser,
        })


# Admin Dashboard API
class AdminDashboardView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        User = get_user_model()

        recipes = Recipe.objects.select_related(
            "category", "created_by"
        ).annotate(
            favourite_count=Count("favourited_by")
        )

        recipe_data = []

        for recipe in recipes:
            data = dict(
                RecipeSerializer(
                    recipe,
                    context={"request": request}
                ).data
            )

            data["favourite_count"] = recipe.favourite_count
            recipe_data.append(data)

        return Response({
            "total_users": User.objects.count(),
            "total_recipes": Recipe.objects.count(),
            "total_favourites": Favourite.objects.count(),
            "total_favourited_users": Favourite.objects.values(
                "user"
            ).distinct().count(),
            "recipes": recipe_data,
        })


class RecipeViewSet(viewsets.ModelViewSet):
    queryset = Recipe.objects.select_related(
        "category", "created_by"
    ).all()

    serializer_class = RecipeSerializer

    permission_classes = [
        permissions.IsAuthenticatedOrReadOnly,
        IsRecipeOwnerOrReadOnly,
    ]

    parser_classes = [JSONParser, MultiPartParser, FormParser]

    search_fields = ["recipe_name", "description", "ingredients"]
    filterset_fields = ["category"]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    def get_queryset(self):
        queryset = super().get_queryset()

        category_name = self.request.query_params.get("category_name")

        if category_name:
            queryset = queryset.filter(
                category__name__iexact=category_name
            )

        return queryset


class MyRecipesView(generics.ListAPIView):
    serializer_class = RecipeSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Recipe.objects.filter(
            created_by=self.request.user
        ).select_related("category", "created_by")


class CategoryListView(generics.ListAPIView):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [permissions.AllowAny]


class FavouriteListCreateView(generics.ListCreateAPIView):
    serializer_class = FavouriteSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Favourite.objects.filter(
            user=self.request.user
        ).select_related(
            "recipe",
            "recipe__category",
            "recipe__created_by",
        )

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class FavouriteDeleteView(generics.DestroyAPIView):
    serializer_class = FavouriteSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Favourite.objects.filter(
            user=self.request.user
        )
