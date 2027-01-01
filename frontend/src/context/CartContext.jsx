import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useAppData } from "./AppDataContext";

const CartContext = createContext(null);
const loadCart = (userId) => {
  if (!userId) return [];
  try { return JSON.parse(localStorage.getItem(`qf_cart_v2_${userId}`)) || []; }
  catch { return []; }
};

export function CartProvider({ children }) {
  const { profile, products } = useAppData();
  const [cartState, setCartState] = useState(() => ({ ownerId: profile?.id || null, items: loadCart(profile?.id) }));
  useEffect(() => {
    if (cartState.ownerId !== (profile?.id || null)) setCartState({ ownerId: profile?.id || null, items: loadCart(profile?.id) });
  }, [profile?.id, cartState.ownerId]);
  const cartItems = cartState.ownerId === (profile?.id || null) ? cartState.items : [];
  useEffect(() => {
    if (profile?.id && cartState.ownerId === profile.id) localStorage.setItem(`qf_cart_v2_${profile.id}`, JSON.stringify(cartState.items));
  }, [cartState, profile?.id]);
  const changeCart = (updater) => setCartState((state) => {
    const ownerId = profile?.id || null;
    const current = state.ownerId === ownerId ? state.items : loadCart(ownerId);
    return { ownerId, items: updater(current) };
  });

  const addToCart = (product) => {
    if (profile?.role !== "CUSTOMER") { alert("Please log in as a customer first."); return; }
    const latest = products.find((p) => p.id === product.id);
    const stock = Number(latest?.availableStock ?? latest?.totalStock ?? latest?.stock ?? product.stock ?? 0);
    if (!latest || latest.isActive === false || stock <= 0) { alert("This product is currently unavailable."); return; }
    changeCart((previous) => {
      const existing = previous.find((item) => item.id === product.id);
      if (existing && existing.quantity >= stock) { alert("Maximum available stock reached."); return previous; }
      if (existing) return previous.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + 1, stock } : item);
      return [...previous, { ...product, stock, quantity: 1 }];
    });
  };

  const updateQuantity = (productId, newQuantity) => {
    const product = products.find((p) => p.id === productId);
    const current = cartItems.find((item) => item.id === productId);
    const stock = Number(product?.availableStock ?? current?.stock ?? 0);
    if (!Number.isInteger(newQuantity) || newQuantity < 1) return;
    changeCart((previous) => previous.map((item) => item.id === productId
      ? { ...item, quantity: Math.min(newQuantity, stock), stock } : item));
  };
  const removeFromCart = (productId) => changeCart((previous) => previous.filter((item) => item.id !== productId));
  const clearCart = () => changeCart(() => []);
  const cartCount = useMemo(() => cartItems.reduce((total, item) => total + item.quantity, 0), [cartItems]);
  const cartTotal = useMemo(() => cartItems.reduce((total, item) => total + Number(item.price) * item.quantity, 0), [cartItems]);

  return <CartContext.Provider value={{ cartItems, addToCart, updateQuantity, removeFromCart, clearCart, cartCount, cartTotal }}>{children}</CartContext.Provider>;
}
export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside CartProvider");
  return context;
}
