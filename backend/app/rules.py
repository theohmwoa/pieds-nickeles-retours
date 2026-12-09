"""Moteur de règles : déterministe, lisible, testable. L'IA ne sert qu'à classer la photo."""

from datetime import date

from .config import settings
from .models import Decision, ImageAnalysis, Order, ReturnReason, ShoeCondition

# Seuil sous lequel on ne fait pas confiance à l'IA -> conseillère.
MIN_CONFIDENCE = 0.6

# Bonus sur le bon d'achat (0 : le bon d'achat vaut le prix payé, son atout est d'être immédiat).
VOUCHER_BONUS_PCT = 0


def days_since_delivery(order: Order, today: date | None = None) -> int:
    return ((today or date.today()) - order.delivered_on).days


def is_within_window(order: Order, today: date | None = None) -> bool:
    return days_since_delivery(order, today) <= settings.return_window_days


# Table de décision : état de la paire -> (décision, renvoi physique ?, options proposées)
DECISION_TABLE: dict[ShoeCondition, tuple[Decision, bool, list[str]]] = {
    ShoeCondition.NEUF: (Decision.RETOUR_RESTOCK, True, ["echange", "avoir", "remboursement"]),
    # Pas de politique écrite dans le cas pour l'état intermédiaire : hypothèse à valider.
    ShoeCondition.PORTE: (Decision.RETOUR_DESTOCKAGE, True, ["avoir", "remboursement"]),
    # Invendable : renvoyer coûte 12 € pour finir à la benne -> on ne la fait pas revenir.
    ShoeCondition.ABIME: (Decision.REMBOURSE_SANS_RETOUR, False, ["avoir", "remboursement"]),
}

MESSAGES: dict[Decision, str] = {
    Decision.REFUSE_HORS_DELAI: "Le délai de retour de {days} jours est dépassé, nous ne pouvons pas accepter ce retour.",
    Decision.RETOUR_RESTOCK: "Votre paire est en parfait état. Déposez-la avec le QR code, aucun carton ni imprimante nécessaire.",
    Decision.RETOUR_DESTOCKAGE: "Votre retour est accepté. Déposez la paire avec le QR code.",
    Decision.REMBOURSE_SANS_RETOUR: "Inutile de nous renvoyer la paire. Choisissez votre remboursement ou votre bon d'achat dès maintenant.",
    Decision.REVUE_HUMAINE: "Une conseillère vérifie votre photo et vous répond sous 24 h.",
}


def decide(
    order: Order, reason: ReturnReason, analysis: ImageAnalysis | None, today: date | None = None
) -> tuple[Decision, bool, list[str], str]:
    if not is_within_window(order, today):
        d = Decision.REFUSE_HORS_DELAI
        return d, False, [], MESSAGES[d].format(days=settings.return_window_days)

    if analysis is None or analysis.confidence < MIN_CONFIDENCE:
        d = Decision.REVUE_HUMAINE
        return d, False, [], MESSAGES[d]

    decision, ship_back, options = DECISION_TABLE[analysis.condition]
    # Un échange n'a de sens que pour une erreur de taille.
    if reason != ReturnReason.TAILLE:
        options = [o for o in options if o != "echange"]
    return decision, ship_back, options, MESSAGES[decision]
