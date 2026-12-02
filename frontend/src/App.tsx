import { Link, Route, Routes } from "react-router-dom";
import Header from "./components/Header";
import CartPage from "./pages/CartPage";
import CheckoutPage from "./pages/CheckoutPage";
import ConfirmationPage from "./pages/ConfirmationPage";
import OrdersPage from "./pages/OrdersPage";
import ProductsPage from "./pages/ProductsPage";

function App() {
  return (
    <>
      <Header />
      <main className="container">
        <Routes>
          <Route path="/" element={<ProductsPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/confirmation/:orderId" element={<ConfirmationPage />} />
          <Route
            path="*"
            element={
              <p>
                Page introuvable. <Link to="/">Retour au catalogue</Link>
              </p>
            }
          />
        </Routes>
      </main>
    </>
  );
}

export default App;