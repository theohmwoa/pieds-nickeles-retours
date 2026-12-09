import { NavLink, Route, Routes } from "react-router-dom";
import { cn } from "@/lib/utils";
import Admin from "./pages/Admin";
import Product from "./pages/Product";
import Return from "./pages/Return";

const links = [
  { to: "/", label: "Produit" },
  { to: "/retour", label: "Service client" },
  { to: "/admin", label: "Back-office" },
];

export default function App() {
  return (
    <div className="min-h-dvh bg-muted/40">
      <header className="flex items-center justify-between border-b bg-background px-6 py-3">
        <span className="font-semibold tracking-tight">Pieds Nickelés</span>
        <nav className="flex gap-1">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end
              className={({ isActive }) =>
                cn("rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground", isActive && "bg-muted text-foreground")
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <Routes>
        <Route path="/" element={<Product />} />
        <Route path="/retour" element={<Return />} />
        <Route path="/admin" element={<Admin />} />
      </Routes>
    </div>
  );
}
