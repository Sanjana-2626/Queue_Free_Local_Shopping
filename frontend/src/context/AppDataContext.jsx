import { createContext, useCallback, useContext, useState } from "react";
import { SESSION_KEY, readSession, errorMessage } from "../services/api";
import * as authService from "../services/authService";
import * as shopService from "../services/shopService";
import * as productService from "../services/productService";

const DataContext = createContext(null);

// Convert a search result into the shape the cart and product cards use.
const toProduct = (p) => ({
  ...p,
  id: p.productId,
  shopId: p.shop.shopId,
  shopName: p.shop.shopName,
});

export function AppDataProvider({ children }) {
  const [profile, setProfile] = useState(() => readSession()?.user || null);
  const [products, setProducts] = useState([]);

  const refreshProducts = useCallback(async () => {
    const list = (await productService.getAvailableProducts()).map(toProduct);
    setProducts(list);
    return list;
  }, []);

  const saveSession = ({ token, user }) => {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ token, user }));
    setProfile(user);
  };

  const registerAccount = async (details) => {
    const { name, email, phone, password, role } = details;

    try {
      await authService.register({ name: name.trim(), email: email.trim().toLowerCase(), phone, password, role });
    } catch (error) {
      return { ok: false, message: errorMessage(error) };
    }

    if (role !== "SHOPKEEPER") return { ok: true };

    // Registering a shop needs a token, so log in once and then create it.
    try {
      const session = await authService.login(email, password);
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      await shopService.registerShop({
        shopName: details.shopName.trim(),
        address: details.address.trim(),
        phone,
        category: details.category,
        openingTime: details.openingTime,
        closingTime: details.closingTime,
      });
      return { ok: true };
    } catch (error) {
      return {
        ok: true,
        warning: `Account created, but the shop was not saved (${errorMessage(error)}). Log in to add your shop.`,
      };
    } finally {
      sessionStorage.removeItem(SESSION_KEY);
    }
  };

  const loginAccount = async (email, password, role) => {
    try {
      const session = await authService.login(email.trim().toLowerCase(), password);
      if (session.user.role !== role) {
        return { ok: false, message: `This account is not a ${role.toLowerCase()} account.` };
      }
      saveSession(session);
      return { ok: true, user: session.user };
    } catch (error) {
      return { ok: false, message: errorMessage(error) };
    }
  };

  const logout = () => {
    sessionStorage.removeItem(SESSION_KEY);
    setProfile(null);
    setProducts([]);
  };

  return (
    <DataContext.Provider value={{ profile, products, refreshProducts, registerAccount, loginAccount, logout }}>
      {children}
    </DataContext.Provider>
  );
}

export const useAppData = () => {
  const context = useContext(DataContext);
  if (!context) throw new Error("useAppData must be used inside AppDataProvider");
  return context;
};
