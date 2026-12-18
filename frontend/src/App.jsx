
import { Navigate, Route, Routes } from "react-router-dom";

import Navbar from "./components/Navbar.jsx";
import Home from "./pages/Home.jsx";
import ExploreRecipes from "./pages/ExploreRecipes.jsx";
import MyRecipes from "./pages/MyRecipes.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";

import { useAuth } from "./context/AuthContext.jsx";


function ProtectedRoute({ children }) {
  const { user } = useAuth();

  return user
    ? children
    : <Navigate to="/" replace />;
}


// Admin-only route protection
function AdminRoute({ children }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (!user.is_staff) {
    return <Navigate to="/" replace />;
  }

  return children;
}


export default function App() {
  return (
    <>
      <Navbar />

      <main>
        <Routes>
          <Route
            path="/"
            element={<Home />}
          />

          <Route
            path="/explore"
            element={<ExploreRecipes />}
          />

          <Route
            path="/my-recipes"
            element={
              <ProtectedRoute>
                <MyRecipes />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin-dashboard"
            element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            }
          />

          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />
        </Routes>
      </main>

      <footer className="site-footer">
        <div className="container d-flex flex-column flex-sm-row justify-content-between gap-2">
          <span>
            <strong>RecipeHub</strong> · Good food, gathered.
          </span>

          <span>Made for the love of cooking.</span>
        </div>
      </footer>
    </>
  );
}
