import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import PaymentForm from "../components/PaymentForm";
import { useAuth } from "../hooks/useAuth";
import { useCart } from "../hooks/useCart";
import { getErrorMessage } from "../services/api";
import { createCheckout } from "../services/shopApi";
import type { CheckoutResponse } from "../types";
import { formatPrice } from "../utils/format";

const publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
const stripePromise = publishableKey ? loadStripe(publishableKey) : null;

export default function CheckoutPage() {
  const { cart, loading } = useCart();
  const { user } = useAuth();
  const [email, setEmail] = useState(user ? user.email : "");
  const [checkout, setCheckout] = useState<CheckoutResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (loading) {
    return <p>Chargement...</p>;
  }

  if (!stripePromise) {
    return (
      <p className="alert error">
        La clé publiable Stripe (VITE_STRIPE_PUBLISHABLE_KEY) est absente du fichier frontend/.env
      </p>
    );
  }

  if (cart.items.length === 0 && !checkout) {
    return (
      <div className="panel center">
        <p>Votre panier est vide : rien à payer pour le moment.</p>
        <Link className="btn" to="/">
          Voir le catalogue
        </Link>
      </div>
    );
  }

  // Crée la commande "en attente" et l'intention de paiement côté serveur
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      setCheckout(await createCheckout(email.trim()));
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <h1>Paiement</h1>

      <div className="panel">
        <h2>Récapitulatif</h2>
        {cart.items.map((item) => (
          <div className="cart-row" key={item.product._id}>
            <div className="cart-info">
              <strong>{item.product.name}</strong>
              <p className="muted">Quantité : {item.quantity}</p>
            </div>
            <strong>{formatPrice(item.subtotal)}</strong>
          </div>
        ))}
        <div className="cart-total">
          <span>Total</span>
          <strong>{formatPrice(cart.total)}</strong>
        </div>
      </div>

      {!checkout ? (
        <form className="panel" onSubmit={handleSubmit}>
          <h2>Vos informations</h2>
          {user && <p className="muted">{`Connecté en tant que ${user.name}`}</p>}
          <div className="form-field">
            <label htmlFor="email">Adresse email (pour le reçu)</label>
            <input
              id="email"
              type="email"
              required
              placeholder="vous@exemple.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          {error && <p className="alert error">{error}</p>}
          <button className="btn btn-block" type="submit" disabled={submitting}>
            {submitting ? "Préparation du paiement..." : "Continuer vers le paiement"}
          </button>
        </form>
      ) : (
        <Elements stripe={stripePromise} options={{ clientSecret: checkout.clientSecret, locale: "fr" }}>
          <PaymentForm orderId={checkout.orderId} totalAmount={checkout.totalAmount} />
        </Elements>
      )}
    </>
  );
}