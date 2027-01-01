import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { errorMessage } from "../../services/api";
import { cancelReservation, getMyReservations } from "../../services/orderService";
import { getQR } from "../../utils/qrStore";
import "../workflow.css";

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(
    () => getMyReservations().then(setOrders).catch((e) => setError(errorMessage(e))).finally(() => setLoading(false)),
    []
  );
  useEffect(() => { load(); }, [load]);

  const cancel = async (id) => {
    if (!window.confirm("Cancel this reservation?")) return;
    setError("");
    try { await cancelReservation(id); } catch (e) { setError(errorMessage(e)); }
    load();
  };

  return <main className="wf-page"><div className="wf-wrap">
    <div className="wf-heading"><div><h1>My Reservations</h1><p className="wf-muted">Track your pickup reservations and QR codes.</p></div><Link to="/customer/dashboard">Continue shopping</Link></div>
    {error && <p className="wf-error" role="alert">{error}</p>}
    {loading ? <p>Loading...</p> : !orders.length ? <section className="wf-card wf-empty"><h2>No reservations yet</h2><p>Your reservations will appear here.</p><Link className="wf-primary wf-linkbtn" to="/customer/dashboard">Browse products</Link></section> :
      orders.map((o) => {
        const active = o.status === "RESERVED";
        const qr = active && getQR(o.reservationCode);
        return <section className="wf-card wf-order" key={o.reservationId}>
          <div><span className="wf-pill">{o.status}</span><h2>Reservation {o.reservationCode}</h2><p className="wf-muted">{new Date(o.createdAt).toLocaleString()}</p>
            <p><b>Pickup at:</b> {o.shop?.shopName}, {o.shop?.address}</p><p>{o.items.map((i) => `${i.productName} × ${i.quantity}`).join(", ")}</p><b>Total: ₹{o.totalAmount}</b>
            <p className="wf-muted">{active ? `Collect before ${new Date(o.expiresAt).toLocaleString()}.` : o.status === "COLLECTED" ? `Collected ${new Date(o.collectedAt).toLocaleString()}.` : "This reservation is no longer valid for pickup."}</p>
            {active && <button className="wf-danger" onClick={() => cancel(o.reservationId)}>Cancel reservation</button>}
          </div>
          {active && <div className="wf-qr">{qr ? <img src={qr} alt={`QR code for ${o.reservationCode}`} width="160" /> : <small>QR is saved only on the device used to reserve.</small>}<small>{o.reservationCode}</small></div>}
        </section>;
      })}
  </div></main>;
}
