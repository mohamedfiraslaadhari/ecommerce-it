import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { getErrorMessage } from "../services/api";
import { fetchMyOrders } from "../services/shopApi";
import type { Order, OrderStatus } from "../types";
import { formatPrice } from "../utils/format";
import "./OrdersPage.css";

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "En attente de paiement",
  paid: "Payée",
  failed: "Paiement échoué",
  cancelled: "Annulée",
};

const formatDate = (value: string): string =>
  new Date(value).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });

export default function OrdersPage() {
  const { user } = useAuth();
  const userId = user ? user.id : null;
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Recharge les commandes quand l'utilisateur se connecte ou se déconnecte
  useEffect(() => {
    let cancelled = false;

    fetchMyOrders()
      .then((data) => {
        if (!cancelled) {
          setOrders(data);
          setError("");
        }
      })
      .catch((e) => {
        if (!cancelled) setError(getErrorMessage(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  return (
    <>
      <h1>Mes commandes</h1>

      {user ? (
        <p className="muted orders-note">{`Commandes du compte ${user.email}`}</p>
      ) : (
        <p className="muted orders-note">
          Ces commandes sont liées à ce navigateur. <Link to="/login">Connectez-vous</Link> pour les
          retrouver sur tous vos appareils.
        </p>
      )}

      {error && <p className="alert error">{error}</p>}
      {loading && <p>Chargement de vos commandes...</p>}

      {!loading && !error && orders.length === 0 && (
        <div className="panel center">
          <p>Vous n'avez pas encore de commande.</p>
          <Link className="btn" to="/">
            Voir le catalogue
          </Link>
        </div>
      )}

      {orders.map((order) => (
        <div className="panel" key={order._id}>
          <div className="order-head">
            <div>
              <strong>{`Commande n° ${order._id.slice(-6).toUpperCase()}`}</strong>
              {order.createdAt && <p className="muted">{formatDate(order.createdAt)}</p>}
            </div>
            <span className={`status-badge status-${order.status}`}>
              {STATUS_LABELS[order.status]}
            </span>
          </div>

          {order.items.map((item) => (
            <div className="cart-row" key={item.product}>
              <div className="cart-info">
                <strong>{item.name}</strong>
                <p className="muted">
                  {item.quantity} x {formatPrice(item.price)}
                </p>
              </div>
              <strong>{formatPrice(item.price * item.quantity)}</strong>
            </div>
          ))}

          <div className="cart-total">
            <span>Total</span>
            <strong>{formatPrice(order.totalAmount)}</strong>
          </div>
        </div>
      ))}
    </>
  );
}