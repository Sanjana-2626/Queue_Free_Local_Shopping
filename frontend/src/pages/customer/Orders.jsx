import { useEffect } from "react";
import { Link } from "react-router-dom";
import QRCode from "react-qr-code";
import { useAppData } from "../../context/AppDataContext";
import "../workflow.css";
export default function Orders(){
  const {myOrders,shops,setOrders}=useAppData();
  useEffect(() => {
    const now = Date.now();
    const expiredIds = myOrders.filter((o) => o.status === "PENDING" && now > new Date(o.expiresAt).getTime()).map((o) => o.id);
    if (expiredIds.length) setOrders((prev) => prev.map((o) => expiredIds.includes(o.id) ? { ...o, status: "EXPIRED" } : o));
  }, [myOrders, setOrders]);
  return <main className="wf-page"><div className="wf-wrap">
    <div className="wf-heading"><div><h1>My Reservations</h1><p className="wf-muted">Track your pickup reservations and QR tokens.</p></div><Link to="/customer/dashboard">Continue shopping</Link></div>
    {!myOrders.length?<section className="wf-card wf-empty"><h2>No reservations yet</h2><p>Your reservations will appear here.</p><Link className="wf-primary wf-linkbtn" to="/customer/dashboard">Browse products</Link></section>:
      myOrders.map(o=>{const shop=shops.find(s=>s.id===o.shopId);return <section className="wf-card wf-order" key={o.id}>
        <div><span className="wf-pill">{o.status}</span><h2>Reservation {o.id}</h2><p className="wf-muted">{new Date(o.createdAt).toLocaleString()}</p>
          <p><b>Pickup at:</b> {shop?.shopName||o.shopName||"Selected shop"}</p><p>{o.items.map(i=>`${i.productName||i.name} × ${i.quantity}`).join(", ")}</p><b>Total: ₹{o.total}</b>
          <p className="wf-muted">{o.status === "PENDING" ? `QR token expires ${new Date(o.expiresAt).toLocaleString()}. Visit the shop and show this token to collect your items.` : o.status === "COLLECTED" ? `Collected ${o.collectedAt ? new Date(o.collectedAt).toLocaleString() : "successfully"}.` : "This reservation is no longer valid for pickup."}</p></div>
        <div className="wf-qr"><QRCode value={JSON.stringify({orderId:o.id,shopId:o.shopId,expiresAt:o.expiresAt})} size={132}/><small>{o.id}</small></div>
      </section>})}
  </div></main>;
}
