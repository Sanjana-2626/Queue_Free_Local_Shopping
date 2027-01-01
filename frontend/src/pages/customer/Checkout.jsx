import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import { useAppData } from "../../context/AppDataContext";
import "../workflow.css";
import { errorMessage } from "../../services/api";
import { createReservation } from "../../services/orderService";
import { saveQR } from "../../utils/qrStore";

export default function Checkout() {
  const { cartItems, cartTotal, removeFromCart } = useCart();
  const { profile } = useAppData();
  const nav = useNavigate();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const shopIds = [...new Set(cartItems.map((item) => item.shopId))];
  const shopCount = shopIds.length;

  // The backend takes one shop per reservation, so send one request for each shop.
  const submit = async (e) => {
    e.preventDefault(); setError("");
    if (!cartItems.length) return setError("Your cart is empty.");
    setBusy(true);
    const failures = [];
    let placed = 0;
    for (const shopId of shopIds) {
      const shopItems = cartItems.filter((item) => item.shopId === shopId);
      try {
        const reservation = await createReservation(shopId, shopItems.map((i) => ({ productId: i.id, quantity: i.quantity })));
        saveQR(reservation.reservationCode, reservation.qrCode);
        shopItems.forEach((i) => removeFromCart(i.id));
        placed += 1;
      } catch (err) {
        failures.push(`${shopItems[0].shopName}: ${errorMessage(err)}`);
      }
    }
    setBusy(false);
    if (!failures.length) return nav("/customer/orders");
    setError(`${placed ? `${placed} reservation(s) placed (see My Reservations). ` : ""}${failures.join("; ")}`);
  };

  return <main className="wf-page"><div className="wf-wrap">
    <Link to="/customer/cart">← Back to cart</Link><h1>Reserve for pickup</h1>
    <p className="wf-muted">Reserve now and collect your items directly from each shop. Payment is made at the shop.</p>
    <div className="wf-columns">
      <form className="wf-card wf-form" onSubmit={submit}>
        <h2>Customer details</h2>
        <p><b>{profile?.name}</b><br /><span className="wf-muted">{profile?.email}</span></p>
        <div className="wf-card"><h3>Pickup shops ({shopCount})</h3>
          {shopIds.map((id) => { const item = cartItems.find((i) => i.shopId === id); return <p key={id}><b>{item.shopName}</b><br /><span className="wf-muted">{item.shopAddress || "Visit this shop to collect your reservation."}</span></p>; })}
        </div>
        {error && <p className="wf-error">{error}</p>}
        <button className="wf-primary" disabled={busy || !cartItems.length}>{busy ? "Reserving..." : "Place"} {!busy && (shopCount > 1 ? `${shopCount} reservations` : "reservation")}</button>
      </form>
      <aside className="wf-card"><h2>Reservation summary</h2>
        {cartItems.map((i) => <div className="wf-row" key={i.id}><span>{i.productName || i.name} × {i.quantity}<small>{i.shopName || i.shop}</small></span><b>₹{i.price * i.quantity}</b></div>)}
        <hr /><div className="wf-row wf-total"><b>Combined total</b><b>₹{cartTotal}</b></div>
        <p className="wf-muted">Each shop receives a separate reservation and QR token. No delivery; collect and pay at each physical shop.</p>
      </aside>
    </div>
  </div></main>;
}
