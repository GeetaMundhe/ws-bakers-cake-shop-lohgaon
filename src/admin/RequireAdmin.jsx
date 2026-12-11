import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext";

export default function RequireAdmin() {
  const { admin, loading } = useAuth();
  const loc = useLocation();

  if (loading) return <div className="adm adm-center"><div className="adm-spinner" /></div>;
  if (!admin) return <Navigate to="/admin/login" replace state={{ from: loc.pathname }} />;
  return <Outlet />;
}