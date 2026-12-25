import { Navigate, Outlet } from "react-router-dom";
import { useAppData } from "../context/AppDataContext";
export default function ShopkeeperLayout() {
  const { profile, currentShop } = useAppData();
  return profile?.role === "SHOPKEEPER" && currentShop ? <Outlet /> : <Navigate to="/login" replace />;
}
