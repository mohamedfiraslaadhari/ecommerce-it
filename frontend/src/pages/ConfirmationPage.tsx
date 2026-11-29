import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useCart } from "../hooks/useCart";
import { getErrorMessage } from "../services/api";
import { fetchOrder } from "../services/shopApi";
import type { Order } from "../types";
import { formatPrice } from "../utils/format";

const MAX_ATTEMPTS = 10;

export default function ConfirmationPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const [searchParams] = useSearchParams();
  const redirectStatus = searchParams.get("redirect_status");
  const { clearCart } = useCart();

  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [attempts, setAttempts] = useState(0);

  // Lit la commande (et la relit quand "attempts" change)
  useEffect(() => {
    if (!orderId) return;
    let cancelled = false;

    fetchOrder(orderId)
      .then((data) => {
        if (!cancelled) {
          setOrder(data);
          setError("");
        }
      })
      .catch((e) => {
        if (!cancelled) setError(getErrorMessage(e));
      });

    return () => {
      cancelled = true;
    };
  }, [orderId, attempts]);

  // Tant que le webhook n'a pas confirmé le paiement, on relit la commande toutes les 2 secondes
  useEffect(() => {
    if (!order || order.status !== "pending" || attempts >= MAX_ATTEMPTS) return;

    const timer = setTimeout(() => setAttempts((n) => n + 1), 2000);
    return () => clearTimeout(timer);
  }, [order, attempts]);

  // Une fois la commande payée, on vide le panier
  const status = order?.status;
  useEffect(() => {
    if (status === "paid") {
      clearCart();
    }
  }, [status, clearCart]);

  if (error && !order) {
    return <p className="alert error">{error}</p>;
  }

  if (!order) {
    return <p>Chargement de votre commande...</p>;
  }

  return (
    <div className="panel">
      {order.status === "paid" && (
        <>
          <h1>Merci pour votre commande !</h1>
          <p className="alert success">Votre paiement a bien été confirmé.</p>
        </>
      )}

      {(order.status === "failed" || order.status === "cancelled") && (
        <>
          <h1>Paiement non abouti</h1>
          <p className="alert error">Le paiement n'a pas pu être finalisé. Vous pouvez réessayer.</p>
          <Link className="btn" to="/checkout">
            Retour au paiement
          </Link>
        </>
      )}

      {order.status === "pending" && (
        <>
          <h1>Validation du paiement</h1>
          {redirectStatus === "failed" ? (
            <p className="alert error">Le paiement a été refusé. Vous pouvez réessayer.</p>
          ) : attempts < MAX_ATTEMPTS ? (
            <p className="alert info">Votre paiement est en cours de validation...</p>
          ) : (
            <p className="alert info">
              La confirmation prend plus de temps que prévu. Actualisez la page dans quelques instants.
            </p>
          )}
        </>
      )}

      <h2>Détail de la commande</h2>
      <p className="muted">Référence : {order._id}</p>
      {order.customerEmail && <p className="muted">Email : {order.customerEmail}</p>}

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

      <div className="actions">
        <Link className="btn" to="/">
          Continuer mes achats
        </Link>
      </div>
    </div>
  );
}