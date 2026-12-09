import { productImage } from "@/images";

// Page produit : point d'entrée du futur guide des tailles. À construire.
export default function Product() {
  return (
    <div className="legacy"><section className="card">
      <img src={productImage("Sprint", 1000)} alt="Sprint vert sauge" className="hero" />
      <h1>Sprint · vert sauge</h1>
      <p className="muted">89 €</p>
      <p>Guide des tailles : à construire ici.</p>
    </section></div>
  );
}
