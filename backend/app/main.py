import logging
import uuid

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from . import rules
from .config import settings
from .data import CUSTOMERS, ORDERS
from .models import Customer, EligibilityResponse, ImageAnalysis, Order, ReturnOutcome, ReturnReason
from .vision import analyze_image

app = FastAPI(title="Pieds Nickelés · Retours API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",")],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Stockage en mémoire : suffisant pour la démo.
TICKETS: dict[str, ReturnOutcome] = {}


@app.get("/health")
def health() -> dict:
    return {"ok": True, "vision": "llm" if settings.anthropic_api_key else "mock"}


@app.get("/customers/{customer_id}", response_model=Customer)
def get_customer(customer_id: str) -> Customer:
    if customer_id not in CUSTOMERS:
        raise HTTPException(404, "Client introuvable")
    return CUSTOMERS[customer_id]


@app.get("/customers/{customer_id}/orders", response_model=list[Order])
def customer_orders(customer_id: str) -> list[Order]:
    return sorted((o for o in ORDERS.values() if o.customer_id == customer_id), key=lambda o: o.delivered_on, reverse=True)


@app.get("/orders", response_model=list[Order])
def list_orders() -> list[Order]:
    return list(ORDERS.values())


@app.get("/orders/{order_id}/eligibility", response_model=EligibilityResponse)
def eligibility(order_id: str) -> EligibilityResponse:
    order = ORDERS.get(order_id.upper())
    if not order:
        raise HTTPException(404, "Commande introuvable")
    days = rules.days_since_delivery(order)
    ok = rules.is_within_window(order)
    msg = (
        f"Livrée il y a {days} jours : retour possible."
        if ok
        else f"Livrée il y a {days} jours : le délai de {settings.return_window_days} jours est dépassé."
    )
    return EligibilityResponse(order=order, days_since_delivery=days, eligible=ok, message=msg)


@app.post("/returns", response_model=ReturnOutcome)
async def create_return(
    order_id: str = Form(...),
    reason: ReturnReason = Form(...),
    photo: UploadFile | None = File(None),
) -> ReturnOutcome:
    order = ORDERS.get(order_id.upper())
    if not order:
        raise HTTPException(404, "Commande introuvable")

    analysis: ImageAnalysis | None = None
    if rules.is_within_window(order) and photo is not None:
        try:
            analysis = analyze_image(await photo.read(), photo.content_type or "image/jpeg")
        except Exception:
            logging.exception("Analyse photo en échec")
            analysis = None  # IA indisponible -> revue humaine

    decision, ship_back, options, message = rules.decide(order, reason, analysis)
    outcome = ReturnOutcome(
        ticket_id=f"T-{uuid.uuid4().hex[:6].upper()}",
        order_id=order.id,
        reason=reason,
        analysis=analysis,
        decision=decision,
        ship_back=ship_back,
        options=options,
        voucher_bonus_pct=rules.VOUCHER_BONUS_PCT if "avoir" in options else 0,
        message=message,
    )
    TICKETS[outcome.ticket_id] = outcome
    return outcome


@app.get("/returns", response_model=list[ReturnOutcome])
def list_returns() -> list[ReturnOutcome]:
    """Back-office : tous les tickets, pour la vue entrepôt."""
    return list(TICKETS.values())
