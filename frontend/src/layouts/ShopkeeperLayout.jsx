import { Navigate, Outlet } from "react-router-dom";
import { useAppData } from "../context/AppDataContext";
export default function ShopkeeperLayout() {
  const { profile } = useAppData();
  return profile?.role === "SHOPKEEPER" ? <Outlet /> : <Navigate to="/login" replace />;
}
