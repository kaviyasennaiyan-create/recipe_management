from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator
from django.db import models


class Category(models.Model):
    name = models.CharField(max_length=80, unique=True)

    class Meta:
        verbose_name_plural = "categories"
        ordering = ["name"]

    def __str__(self):
        return self.name


class Recipe(models.Model):
    DIFFICULTY_CHOICES = [
        ("easy", "Easy"),
        ("medium", "Medium"),
        ("hard", "Hard"),
    ]

    recipe_name = models.CharField(max_length=160)
    description = models.CharField(max_length=500)
    ingredients = models.TextField()
    instructions = models.TextField()
    cooking_time = models.PositiveSmallIntegerField(
        validators=[
            MinValueValidator(1),
            MaxValueValidator(1440),
        ]
    )
    difficulty = models.CharField(
        choices=DIFFICULTY_CHOICES,
        default="easy",
        max_length=10,
    )
    image = models.ImageField(
        blank=True,
        upload_to="cloudinary_recipes/%Y/%m/",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    category = models.ForeignKey(
        Category,
        on_delete=models.PROTECT,
        related_name="recipes",
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="recipes",
    )

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.recipe_name


class Favourite(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    recipe = models.ForeignKey(
        Recipe,
        on_delete=models.CASCADE,
        related_name="favourited_by",
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="favourites",
    )

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=("user", "recipe"),
                name="unique_user_recipe_favourite",
            ),
        ]

    def __str__(self):
        return f"{self.user.username} - {self.recipe.recipe_name}"
