from datetime import date, timedelta

from app.models import Decision, ImageAnalysis, Order, ReturnReason, ShoeCondition
from app.rules import decide


def order(days_ago: int) -> Order:
    return Order(id="X", customer="c", product="Sprint", size=39, color="v", price=89, delivered_on=date.today() - timedelta(days=days_ago))


def a(cond: ShoeCondition, conf: float = 0.9) -> ImageAnalysis:
    return ImageAnalysis(condition=cond, confidence=conf, observations="")


def test_hors_delai():
    assert decide(order(61), ReturnReason.TAILLE, a(ShoeCondition.NEUF))[0] == Decision.REFUSE_HORS_DELAI


def test_neuf_restock_avec_echange_si_taille():
    d, ship, opts, _ = decide(order(5), ReturnReason.TAILLE, a(ShoeCondition.NEUF))
    assert d == Decision.RETOUR_RESTOCK and ship and "echange" in opts


def test_pas_echange_si_pas_taille():
    _, _, opts, _ = decide(order(5), ReturnReason.CHANGE_AVIS, a(ShoeCondition.NEUF))
    assert "echange" not in opts


def test_abime_pas_de_renvoi():
    d, ship, _, _ = decide(order(5), ReturnReason.CONFORT, a(ShoeCondition.ABIME))
    assert d == Decision.REMBOURSE_SANS_RETOUR and not ship


def test_faible_confiance_revue_humaine():
    assert decide(order(5), ReturnReason.TAILLE, a(ShoeCondition.NEUF, 0.3))[0] == Decision.REVUE_HUMAINE
