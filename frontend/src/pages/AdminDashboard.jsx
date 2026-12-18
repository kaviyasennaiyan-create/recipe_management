

import { useEffect, useState } from "react";
import { api } from "../services/api.js";

export default function AdminDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  const loadDashboard = async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const data = await api.adminDashboard();
      setDashboard(data);
    } catch (err) {
      setError(err.message || "Unable to load dashboard.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleDelete = async (recipe) => {
    const confirmDelete = window.confirm(
      `Are you sure you want to delete "${recipe.recipe_name}"?`
    );

    if (!confirmDelete) return;

    try {
      setDeletingId(recipe.id);
      setError("");

      await api.deleteRecipe(recipe.id);
      await loadDashboard(true);
    } catch (err) {
      setError(err.message || "Unable to delete recipe.");
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-warning" />
        <p className="mt-3">Loading admin dashboard...</p>
      </div>
    );
  }

  if (error && !dashboard) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger">{error}</div>

        <button
          className="btn btn-dark"
          onClick={() => loadDashboard(true)}
        >
          Try Again
        </button>
      </div>
    );
  }

  if (!dashboard) return null;

  const stats = [
    {
      title: "Total Users",
      value: dashboard.total_users,
      icon: "bi-people",
    },
    {
      title: "Total Recipes",
      value: dashboard.total_recipes,
      icon: "bi-journal-richtext",
    },
    {
      title: "Total Favourites",
      value: dashboard.total_favourites,
      icon: "bi-heart",
    },
    {
      title: "Favourite Users",
      value: dashboard.total_favourited_users,
      icon: "bi-person-heart",
    },
  ];

  return (
    <div className="container py-5 admin-dashboard">

      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <h2 className="fw-bold">Admin Dashboard</h2>
          <p className="text-muted mb-0">
            Manage users' recipes and monitor RecipeHub activity.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-outline-dark rounded-pill px-4"
          onClick={() => loadDashboard(true)}
          disabled={refreshing}
        >
          {refreshing ? (
            <>
              <span className="spinner-border spinner-border-sm me-2" />
              Refreshing...
            </>
          ) : (
            <>
              <i className="bi bi-arrow-clockwise me-2" />
              Refresh
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="alert alert-danger">
          {error}
        </div>
      )}

      <div className="row g-4 mb-5">
        {stats.map((item) => (
          <div
            className="col-12 col-sm-6 col-xl-3"
            key={item.title}
          >
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body p-4">
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <p className="text-muted mb-2">
                      {item.title}
                    </p>
                    <h3 className="fw-bold mb-0">
                      {item.value ?? 0}
                    </h3>
                  </div>

                  <div className="rounded-circle bg-warning-subtle p-3">
                    <i className={`bi ${item.icon} fs-3 text-dark`} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-body p-4">
          <h4 className="fw-bold mb-4">All Recipes</h4>

          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead className="table-light">
                <tr>
                  <th>Recipe</th>
                  <th>Category</th>
                  <th>Added By</th>
                  <th>Favourites</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {dashboard.recipes?.length > 0 ? (
                  dashboard.recipes.map((recipe) => (
                    <tr key={recipe.id}>
                      <td>
                        <strong>{recipe.recipe_name}</strong>
                      </td>

                      <td>
                        {recipe.category_name || "—"}
                      </td>

                      <td>
                        {recipe.created_by_name || "Unknown"}
                      </td>

                      <td>
                        <span className="badge text-bg-danger">
                          <i className="bi bi-heart-fill me-1" />
                          {recipe.favourite_count ?? 0}
                        </span>
                      </td>

                      <td>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => handleDelete(recipe)}
                          disabled={deletingId === recipe.id}
                        >
                          {deletingId === recipe.id ? (
                            "Deleting..."
                          ) : (
                            <>
                              <i className="bi bi-trash me-1" />
                              Delete
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="text-center py-4">
                      No recipes found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
