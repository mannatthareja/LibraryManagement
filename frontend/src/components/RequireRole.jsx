import { Navigate, Outlet } from "react-router-dom";
import { dashboardPaths, useAuth } from "../context/AuthContext";
import Loading from "./Loading";

export default function RequireRole({ role }) {
  const { user, initializing } = useAuth();
  if (initializing) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={dashboardPaths[user.role]} replace />;
  return <Outlet />;
}
