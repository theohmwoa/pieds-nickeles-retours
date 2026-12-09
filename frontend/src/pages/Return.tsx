import { useState } from "react";
import { api, REASON_LABELS, type Eligibility, type ReturnOutcome, type ReturnReason } from "../api";

type Step = "order" | "reason" | "photo" | "result";

export default function Return() {
  const [step, setStep] = useState<Step>("order");
  const [orderId, setOrderId] = useState("");
  const [elig, setElig] = useState<Eligibility | null>(null);
  const [reason, setReason] = useState<ReturnReason | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [outcome, setOutcome] = useState<ReturnOutcome | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    setError(null);
    setLoading(true);
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setStep("order");
    setElig(null);
    setReason(null);
    setPhoto(null);
    setOutcome(null);
  };

  return (
    <section className="card">
      <h1>Retourner un article</h1>

      {step === "order" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run(async () => {
              const r = await api.eligibility(orderId.trim());
              setElig(r);
              if (r.eligible) setStep("reason");
            });
          }}
        >
          <label>
            Numéro de commande
            <input value={orderId} onChange={(e) => setOrderId(e.target.value)} placeholder="PN-1001" />
          </label>
          <p className="muted">Démo : PN-1001 à PN-1004 (PN-1003 est hors délai).</p>
          <button disabled={!orderId || loading}>Continuer</button>
          {elig && !elig.eligible && <p className="alert">{elig.message}</p>}
        </form>
      )}

      {step === "reason" && elig && (
        <div>
          <p>
            {elig.order.product} · taille {elig.order.size} · {elig.order.color}
            <br />
            <span className="muted">{elig.message}</span>
          </p>
          <p>Pourquoi souhaitez-vous la retourner ?</p>
          <div className="choices">
            {(Object.keys(REASON_LABELS) as ReturnReason[]).map((r) => (
              <button key={r} className={reason === r ? "selected" : ""} onClick={() => setReason(r)}>
                {REASON_LABELS[r]}
              </button>
            ))}
          </div>
          <button disabled={!reason} onClick={() => setStep("photo")}>
            Continuer
          </button>
        </div>
      )}

      {step === "photo" && elig && reason && (
        <div>
          <p>Prenez une photo de la paire, semelles visibles.</p>
          <input type="file" accept="image/*" capture="environment" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
          {photo && <img src={URL.createObjectURL(photo)} alt="Aperçu" className="preview" />}
          <button
            disabled={!photo || loading}
            onClick={() =>
              run(async () => {
                setOutcome(await api.createReturn(elig.order.id, reason, photo));
                setStep("result");
              })
            }
          >
            {loading ? "Analyse en cours…" : "Envoyer"}
          </button>
        </div>
      )}

      {step === "result" && outcome && (
        <div>
          <p className="muted">Ticket {outcome.ticket_id}</p>
          <p className="result">{outcome.message}</p>
          {outcome.ship_back && (
            <img src="https://placehold.co/600x400?text=QR+code+de+depot" alt="QR code de dépôt" className="preview" />
          )}
          {outcome.options.length > 0 && (
            <div className="choices">
              {outcome.options.map((o) => (
                <button key={o}>
                  {o === "avoir" && `Bon d'achat immédiat (+${outcome.voucher_bonus_pct} %)`}
                  {o === "remboursement" && "Remboursement"}
                  {o === "echange" && "Échanger la taille"}
                </button>
              ))}
            </div>
          )}
          <button className="link" onClick={reset}>
            Nouveau retour
          </button>
        </div>
      )}

      {error && <p className="alert">{error}</p>}
    </section>
  );
}
