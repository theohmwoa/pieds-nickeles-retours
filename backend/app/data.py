"""Données fictives en dur pour la démo (Pieds Nickelés est une marque fictive)."""

from datetime import date, timedelta

from .models import Customer, Order

_today = date.today()
_d = lambda n: _today - timedelta(days=n)  # noqa: E731

CUSTOMERS: dict[str, Customer] = {"theo": Customer(id="theo", first_name="Théo")}

ORDERS: dict[str, Order] = {
    o.id: o
    for o in [
        # Compte de démo « Théo » : un cas par branche du flow.
        Order(id="PN-2041", customer_id="theo", customer="Théo", product="Sprint", size=42, color="vert sauge", price=89, delivered_on=_d(4)),
        Order(id="PN-1987", customer_id="theo", customer="Théo", product="Flâneuse", size=42, color="beige", price=79, delivered_on=_d(26)),
        Order(id="PN-1702", customer_id="theo", customer="Théo", product="Rando Urbaine", size=43, color="noir", price=99, delivered_on=_d(74)),
        # Commandes saisissables à la main.
        Order(id="PN-1001", customer="Clara", product="Sprint", size=39, color="vert sauge", price=89, delivered_on=_d(5)),
        Order(id="PN-1002", customer="Jean-Marc", product="Sprint", size=42, color="vert sauge", price=89, delivered_on=_d(21)),
        Order(id="PN-1003", customer="Le Collectionneur", product="Rando Urbaine", size=43, color="noir", price=99, delivered_on=_d(75)),
        Order(id="PN-1004", customer="Festivalier", product="Flâneuse", size=41, color="blanc", price=79, delivered_on=_d(3)),
    ]
}
