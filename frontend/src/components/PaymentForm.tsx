import { useState } from "react";
import type { FormEvent } from "react";
import { PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { formatPrice } from "../utils/format";

interface PaymentFormProps {
  orderId: string;
  totalAmount: number;
}

export default function PaymentForm({ orderId, totalAmount }: PaymentFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setSubmitting(true);
    setMessage("");

    // Si le paiement aboutit, Stripe redirige vers la page de confirmation
    const result = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/confirmation/${orderId}`,
      },
    });

    // On n'arrive ici qu'en cas d'erreur (carte refusée, données invalides...)
    if (result.error) {
      setMessage(result.error.message ?? "Le paiement a échoué");
    }
    setSubmitting(false);
  };

  return (
    <form onSubmit={handleSubmit} className="panel">
      <h2>Paiement sécurisé</h2>
      <PaymentElement />
      {message && <p className="alert error">{message}</p>}
      <button className="btn btn-block" type="submit" disabled={!stripe || submitting}>
        {submitting ? "Paiement en cours..." : `Payer ${formatPrice(totalAmount)}`}
      </button>
    </form>
  );
}