import { NavLink } from "react-router-dom";
import { useCart } from "../hooks/useCart";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? "nav-link active" : "nav-link";

export default function Header() {
  const { cart } = useCart();

  return (
    <header className="header">
      <div className="container header-inner">
        <NavLink to="/" className="brand">
          Boutique Informatique
        </NavLink>
        <nav className="nav">
          <NavLink to="/" end className={linkClass}>
            Catalogue
          </NavLink>
          <NavLink to="/orders" className={linkClass}>
            Mes commandes
          </NavLink>
          <NavLink to="/cart" className={linkClass}>
            Panier <span className="badge">{cart.itemCount}</span>
          </NavLink>
        </nav>
      </div>
    </header>
  );
}