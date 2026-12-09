export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export type Order = {
  id: string;
  customer_id?: string | null;
  customer: string;
  product: string;
  size: number;
  color: string;
  price: number;
  delivered_on: string;
};

export type Eligibility = {
  order: Order;
  days_since_delivery: number;
  eligible: boolean;
  message: string;
};

export type ReturnReason = "taille" | "pas_comme_photo" | "confort" | "change_avis";
export type Condition = "neuf" | "porte" | "abime";
export type Decision =
  | "refuse_hors_delai"
  | "retour_restock"
  | "retour_destockage"
  | "rembourse_sans_retour"
  | "revue_humaine";

export type ReturnOutcome = {
  ticket_id: string;
  order_id: string;
  reason: ReturnReason;
  analysis: { condition: Condition; confidence: number; observations: string } | null;
  decision: Decision;
  ship_back: boolean;
  options: string[];
  voucher_bonus_pct: number;
  message: string;
};

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.detail ?? res.statusText);
  return res.json();
}

export const api = {
  customer: (id: string) => fetch(`${API_URL}/customers/${id}`).then(json<{ id: string; first_name: string }>),
  customerOrders: (id: string) => fetch(`${API_URL}/customers/${id}/orders`).then(json<Order[]>),
  orders: () => fetch(`${API_URL}/orders`).then(json<Order[]>),
  eligibility: (id: string) => fetch(`${API_URL}/orders/${id}/eligibility`).then(json<Eligibility>),
  createReturn: (orderId: string, reason: ReturnReason, photo: File | null) => {
    const body = new FormData();
    body.append("order_id", orderId);
    body.append("reason", reason);
    if (photo) body.append("photo", photo);
    return fetch(`${API_URL}/returns`, { method: "POST", body }).then(json<ReturnOutcome>);
  },
  returns: () => fetch(`${API_URL}/returns`).then(json<ReturnOutcome[]>),
};

export const REASON_LABELS: Record<ReturnReason, string> = {
  taille: "La taille ne va pas",
  pas_comme_photo: "Pas comme sur la photo",
  confort: "Pas confortable",
  change_avis: "J'ai changé d'avis",
};

export const DECISION_LABELS: Record<Decision, string> = {
  refuse_hors_delai: "Refusé · hors délai",
  retour_restock: "Retour → stock neuf",
  retour_destockage: "Retour → déstockage",
  rembourse_sans_retour: "Remboursé sans retour",
  revue_humaine: "Revue humaine",
};
