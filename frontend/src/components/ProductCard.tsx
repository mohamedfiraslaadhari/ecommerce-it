import type { Product } from "../types";
import { formatPrice } from "../utils/format";

interface ProductCardProps {
  product: Product;
  onAdd: (productId: string) => void;
  disabled?: boolean;
}

export default function ProductCard({ product, onAdd, disabled = false }: ProductCardProps) {
  const outOfStock = product.stock === 0;

  return (
    <article className="card">
      {product.image && (
        <img className="card-image" src={product.image} alt={product.name} loading="lazy" />
      )}
      <div className="card-body">
        <span className="tag">{product.category}</span>
        <h3>{product.name}</h3>
        <p className="muted">{product.description}</p>
        <div className="card-footer">
          <strong className="price">{formatPrice(product.price)}</strong>
          <span className={outOfStock ? "stock out" : "stock"}>
            {outOfStock ? "Rupture de stock" : `${product.stock} en stock`}
          </span>
        </div>
        <button
          className="btn"
          onClick={() => onAdd(product._id)}
          disabled={disabled || outOfStock}
        >
          Ajouter au panier
        </button>
      </div>
    </article>
  );
}