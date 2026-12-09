import { NavLink, Route, Routes } from "react-router-dom";
import Admin from "./pages/Admin";
import Product from "./pages/Product";
import Return from "./pages/Return";

export default function App() {
  return (
    <>
      <header className="nav">
        <strong>Pieds Nickelés</strong>
        <nav>
          <NavLink to="/" end>Produit</NavLink>
          <NavLink to="/retour">Retour</NavLink>
          <NavLink to="/admin">Back-office</NavLink>
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Product />} />
          <Route path="/retour" element={<Return />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </main>
    </>
  );
}
