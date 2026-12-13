import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function ProtectedRoute() {
  const { pathname } = useLocation();
  return useAuth().user ? (
    <Outlet />
  ) : (
    <Navigate to="/login" replace state={{ from: pathname }} />
  );
}
export function AdminRoute() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return user.role === "ADMIN" ? <Outlet /> : <Navigate to="/" replace />;
}
