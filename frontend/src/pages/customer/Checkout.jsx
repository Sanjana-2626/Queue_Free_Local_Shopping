import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import { useAppData } from "../../context/AppDataContext";
import "../workflow.css";

export default function Checkout() {
  const { cartItems, cartTotal, clearCart } = useCart();
  const { placeOrders, shops, profile } = useAppData();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: profile?.name || "", phone: profile?.phone || "" });
  const [error, setError] = useState("");
  const shopCount = new Set(cartItems.map((item) => item.shopId).filter(Boolean)).size;

  const submit = (e) => {
    e.preventDefault(); setError("");
    if (!cartItems.length) return setError("Your cart is empty.");
    if (cartItems.some((item) => !item.shopId)) return setError("A product is missing its shop details. Please remove it and add it again.");
    if (!/^[0-9]{10}$/.test(form.phone)) return setError("Enter a valid 10-digit phone number.");
    try {
      const created = placeOrders(cartItems, form);
      clearCart();
      nav("/customer/orders", { state: { newOrderIds: created.map((order) => order.id) } });
    } catch (err) { setError(err.message); }
  };

  return <main className="wf-page"><div className="wf-wrap">
    <Link to="/customer/cart">← Back to cart</Link><h1>Reserve for pickup</h1>
    <p className="wf-muted">Reserve now and collect your items directly from each shop. Payment is made at the shop.</p>
    <div className="wf-columns">
      <form className="wf-card wf-form" onSubmit={submit}>
        <h2>Customer details</h2>
        <label>Full name<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <label>Mobile number<input required maxLength="10" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "") })} /></label>
        <div className="wf-card"><h3>Pickup shops ({shopCount})</h3>
          {[...new Set(cartItems.map((item) => item.shopId))].map((id) => { const shop = shops.find((s) => s.id === id); return <p key={id}><b>{shop?.shopName || cartItems.find((i) => i.shopId === id)?.shopName || "Selected shop"}</b><br /><span className="wf-muted">{shop?.address || "Visit this shop to collect your reservation."}</span></p>; })}
        </div>
        {error && <p className="wf-error">{error}</p>}
        <button className="wf-primary">Place {shopCount > 1 ? `${shopCount} reservations` : "reservation"}</button>
      </form>
      <aside className="wf-card"><h2>Reservation summary</h2>
        {cartItems.map((i) => <div className="wf-row" key={i.id}><span>{i.productName || i.name} × {i.quantity}<small>{i.shopName || i.shop}</small></span><b>₹{i.price * i.quantity}</b></div>)}
        <hr /><div className="wf-row wf-total"><b>Combined total</b><b>₹{cartTotal}</b></div>
        <p className="wf-muted">Each shop receives a separate reservation and QR token. No delivery; collect and pay at each physical shop.</p>
      </aside>
    </div>
  </div></main>;
}
