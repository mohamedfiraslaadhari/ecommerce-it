import { useEffect, useState } from "react";
import ProductCard from "../components/ProductCard";
import { useCart } from "../hooks/useCart";
import { getErrorMessage } from "../services/api";
import { fetchProducts } from "../services/shopApi";
import type { Product } from "../types";
import { CATEGORIES } from "../utils/format";

export default function ProductsPage() {
  const { addItem, error: cartError } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Recharge la liste quand le filtre change (avec un petit délai pendant la frappe)
  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(() => {
      setLoading(true);
      fetchProducts({ category, search })
        .then((data) => {
          if (!cancelled) {
            setProducts(data);
            setError("");
          }
        })
        .catch((e) => {
          if (!cancelled) setError(getErrorMessage(e));
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [category, search]);

  const handleAdd = async (productId: string) => {
    setNotice("");
    const ok = await addItem(productId, 1);
    if (ok) {
      setNotice("Produit ajouté au panier");
    }
  };

  return (
    <>
      <h1>Catalogue</h1>

      <div className="toolbar">
        <input
          type="search"
          placeholder="Rechercher un produit..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <select value={category} onChange={(event) => setCategory(event.target.value)}>
          <option value="">Toutes les catégories</option>
          {CATEGORIES.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>

      {notice && <p className="alert success">{notice}</p>}
      {cartError && <p className="alert error">{cartError}</p>}
      {error && <p className="alert error">{error}</p>}
      {loading && <p>Chargement des produits...</p>}

      {!loading && !error && products.length === 0 && (
        <p className="muted">Aucun produit ne correspond à votre recherche.</p>
      )}

      <div className="grid">
        {products.map((product) => (
          <ProductCard key={product._id} product={product} onAdd={handleAdd} />
        ))}
      </div>
    </>
  );
}