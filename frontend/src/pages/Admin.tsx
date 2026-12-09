import { useEffect, useState } from "react";
import { api, DECISION_LABELS, type ReturnOutcome } from "../api";

export default function Admin() {
  const [rows, setRows] = useState<ReturnOutcome[]>([]);

  useEffect(() => {
    const load = () => api.returns().then(setRows).catch(() => {});
    load();
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="legacy"><section className="card wide">
      <h1>Retours · vue entrepôt</h1>
      {rows.length === 0 ? (
        <p className="muted">Aucun ticket pour l'instant.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Ticket</th>
              <th>Commande</th>
              <th>Motif</th>
              <th>État (IA)</th>
              <th>Décision</th>
              <th>Renvoi</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.ticket_id}>
                <td>{r.ticket_id}</td>
                <td>{r.order_id}</td>
                <td>{r.reason}</td>
                <td>{r.analysis ? `${r.analysis.condition} (${Math.round(r.analysis.confidence * 100)} %)` : "—"}</td>
                <td>{DECISION_LABELS[r.decision]}</td>
                <td>{r.ship_back ? "oui" : "non"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section></div>
  );
}
