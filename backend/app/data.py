"""Données fictives en dur pour la démo (Pieds Nickelés est une marque fictive)."""

from datetime import date, timedelta

from .models import Order

_today = date.today()

ORDERS: dict[str, Order] = {
    o.id: o
    for o in [
        Order(id="PN-1001", customer="Clara", product="Sprint", size=39, color="vert sauge", price=89, delivered_on=_today - timedelta(days=5)),
        Order(id="PN-1002", customer="Jean-Marc", product="Sprint", size=42, color="vert sauge", price=89, delivered_on=_today - timedelta(days=21)),
        Order(id="PN-1003", customer="Le Collectionneur", product="Rando Urbaine", size=43, color="noir", price=99, delivered_on=_today - timedelta(days=75)),
        Order(id="PN-1004", customer="Festivalier", product="Flâneuse", size=41, color="blanc", price=79, delivered_on=_today - timedelta(days=3)),
    ]
}
