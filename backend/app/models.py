from datetime import date
from enum import Enum

from pydantic import BaseModel, Field


class ReturnReason(str, Enum):
    TAILLE = "taille"
    PAS_COMME_PHOTO = "pas_comme_photo"
    CONFORT = "confort"
    CHANGE_AVIS = "change_avis"


class ShoeCondition(str, Enum):
    """Les SEULES sorties possibles du traitement d'image."""

    NEUF = "neuf"  # jamais portée / juste essayée -> restock
    PORTE = "porte"  # traces d'usage légères -> déstockage
    ABIME = "abime"  # boue, usure, dégâts -> invendable


class Decision(str, Enum):
    REFUSE_HORS_DELAI = "refuse_hors_delai"
    RETOUR_RESTOCK = "retour_restock"
    RETOUR_DESTOCKAGE = "retour_destockage"
    REMBOURSE_SANS_RETOUR = "rembourse_sans_retour"
    REVUE_HUMAINE = "revue_humaine"


class Order(BaseModel):
    id: str
    customer_id: str | None = None
    customer: str
    product: str
    size: float
    color: str
    price: float
    delivered_on: date


class Customer(BaseModel):
    id: str
    first_name: str


class EligibilityResponse(BaseModel):
    order: Order
    days_since_delivery: int
    eligible: bool
    message: str


class ImageAnalysis(BaseModel):
    condition: ShoeCondition
    confidence: float = Field(ge=0, le=1)
    observations: str = Field(description="Une phrase factuelle sur ce qui est visible.")


class ReturnOutcome(BaseModel):
    ticket_id: str
    order_id: str
    reason: ReturnReason
    analysis: ImageAnalysis | None
    decision: Decision
    ship_back: bool
    options: list[str]  # "remboursement", "avoir", "echange"
    voucher_bonus_pct: int
    message: str
