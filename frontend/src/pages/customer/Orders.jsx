import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { errorMessage } from "../../services/api";
import { cancelReservation, getMyReservations } from "../../services/orderService";
import { getQR } from "../../utils/qrStore";
import "../workflow.css";
import "./Orders.css";

const statusLabel = (status) => ({
  RESERVED: "Reserved",
  PENDING: "Reserved",
  COLLECTED: "Collected",
  EXPIRED: "Expired",
  CANCELLED: "Cancelled",
}[status] || status);

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const reservations = await getMyReservations();
      setOrders(reservations);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const cancel = async (id) => {
    if (!window.confirm("Cancel this reservation?")) return;
    setCancellingId(id);
    setError("");
    try {
      await cancelReservation(id);
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setCancellingId("");
    }
  };

  return (
    <main className="wf-page reservations-page">
      <div className="wf-wrap reservations-wrap">
        <header className="reservations-header">
          <div>
            <p className="reservations-eyebrow">QUEUEFREE · PICKUP TRACKER</p>
            <h1>My Reservations</h1>
            <p className="wf-muted">Track your pickup reservations and QR codes.</p>
          </div>
          <Link className="reservations-continue" to="/customer/dashboard">Continue shopping</Link>
        </header>

        {error && <p className="wf-error" role="alert">{error}</p>}

        {loading ? (
          <section className="wf-card reservations-empty">Loading your reservations...</section>
        ) : !orders.length ? (
          <section className="wf-card reservations-empty">
            <h2>No reservations yet</h2>
            <p>Your reservations will appear here after checkout.</p>
            <Link className="reservations-primary-link" to="/customer/dashboard">Browse products</Link>
          </section>
        ) : (
          <div className="reservations-list">
            {orders.map((order) => {
              const active = order.status === "RESERVED" || order.status === "PENDING";
              const qr = active ? getQR(order.reservationCode) : null;
              return (
                <article className="reservation-card" key={order.reservationId}>
                  <div className="reservation-main">
                    <div className="reservation-card-top">
                      <span className={`reservation-status status-${String(order.status).toLowerCase()}`}>
                        {statusLabel(order.status)}
                      </span>
                      <span className="reservation-date">{new Date(order.createdAt).toLocaleString()}</span>
                    </div>
                    <h2>{order.reservationCode}</h2>
                    <div className="reservation-shop-block">
                      <span className="reservation-info-label">PICKUP LOCATION</span>
                      <strong>{order.shop?.shopName || "Shop"}</strong>
                      <span>{order.shop?.address || "Address not available"}</span>
                    </div>
                    <div className="reservation-items">
                      <span className="reservation-info-label">ITEMS</span>
                      {order.items.map((item) => (
                        <div className="reservation-item" key={item.productId || `${item.productName}-${item.quantity}`}>
                          <span>{item.productName} <b>× {item.quantity}</b></span>
                          <span>₹{Number(item.unitPrice) * Number(item.quantity)}</span>
                        </div>
                      ))}
                    </div>
                    <div className="reservation-total-row">
                      <span>Total amount</span>
                      <strong>₹{order.totalAmount}</strong>
                    </div>
                    <p className="reservation-note">
                      {active
                        ? `Please collect before ${new Date(order.expiresAt).toLocaleString()}.`
                        : order.status === "COLLECTED"
                          ? `Collected on ${new Date(order.collectedAt).toLocaleString()}.`
                          : "This reservation is no longer valid for pickup."}
                    </p>
                    {active && (
                      <button className="reservation-cancel-btn" disabled={cancellingId === order.reservationId} onClick={() => cancel(order.reservationId)}>
                        {cancellingId === order.reservationId ? "Cancelling..." : "Cancel reservation"}
                      </button>
                    )}
                  </div>
                  {active && (
                    <aside className="reservation-qr-panel">
                      <span className="reservation-info-label">PICKUP QR CODE</span>
                      {qr ? <img src={qr} alt={`QR code for ${order.reservationCode}`} /> : <div className="reservation-qr-missing">QR is available on the device used to create this reservation.</div>}
                      <strong>{order.reservationCode}</strong>
                      <small>Show this QR at the shop.</small>
                    </aside>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
