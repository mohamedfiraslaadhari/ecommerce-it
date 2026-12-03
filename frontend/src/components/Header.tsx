import { NavLink } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useCart } from "../hooks/useCart";
import "./Header.css";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? "nav-link active" : "nav-link";

export default function Header() {
  const { cart } = useCart();
  const { user, logout } = useAuth();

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
          {user ? (
            <>
              <span className="nav-user">{user.name}</span>
              <button className="nav-button" onClick={logout}>
                Déconnexion
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={linkClass}>
                Connexion
              </NavLink>
              <NavLink to="/register" className={linkClass}>
                Inscription
              </NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}