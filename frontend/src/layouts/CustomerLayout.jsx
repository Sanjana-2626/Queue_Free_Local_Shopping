import { Navigate, Outlet } from "react-router-dom";
import { useAppData } from "../context/AppDataContext";
export default function CustomerLayout() {
  const { profile } = useAppData();
  return profile?.role === "CUSTOMER" ? <Outlet /> : <Navigate to="/login" replace />;
}
