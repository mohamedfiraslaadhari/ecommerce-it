import { Link } from "react-router-dom";
import { useCart } from "../hooks/useCart";
import { formatPrice } from "../utils/format";

export default function CartPage() {
  const { cart, loading, error, updateItem, removeItem, clearCart } = useCart();

  if (loading) {
    return <p>Chargement du panier...</p>;
  }

  return (
    <>
      <h1>Mon panier</h1>

      {error && <p className="alert error">{error}</p>}

      {cart.items.length === 0 ? (
        <div className="panel center">
          <p>Votre panier est vide.</p>
          <Link className="btn" to="/">
            Voir le catalogue
          </Link>
        </div>
      ) : (
        <div className="panel">
          {cart.items.map((item) => (
            <div className="cart-row" key={item.product._id}>
              <img src={item.product.image} alt={item.product.name} />
              <div className="cart-info">
                <strong>{item.product.name}</strong>
                <p className="muted">{formatPrice(item.product.price)} l'unité</p>
              </div>
              <div className="qty">
                <button
                  className="btn btn-secondary btn-small"
                  onClick={() => updateItem(item.product._id, item.quantity - 1)}
                  disabled={item.quantity <= 1}
                  aria-label="Diminuer la quantité"
                >
                  -
                </button>
                <span>{item.quantity}</span>
                <button
                  className="btn btn-secondary btn-small"
                  onClick={() => updateItem(item.product._id, item.quantity + 1)}
                  disabled={item.quantity >= item.product.stock}
                  aria-label="Augmenter la quantité"
                >
                  +
                </button>
              </div>
              <strong>{formatPrice(item.subtotal)}</strong>
              <button
                className="btn btn-secondary btn-small"
                onClick={() => removeItem(item.product._id)}
              >
                Supprimer
              </button>
            </div>
          ))}

          <div className="cart-total">
            <span>Total</span>
            <strong>{formatPrice(cart.total)}</strong>
          </div>

          <div className="actions">
            <Link className="btn" to="/checkout">
              Passer au paiement
            </Link>
            <button className="btn btn-secondary" onClick={() => clearCart()}>
              Vider le panier
            </button>
          </div>
        </div>
      )}
    </>
  );
}