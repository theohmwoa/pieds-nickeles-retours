# Pieds Nickelés · Le cimetière des retours

Hackathon Product Builders Paris (9 décembre 2026). Cas fictif : `docs/`.

## Principe

Un maximum de règles claires, un minimum d'IA. L'IA (LangChain + Claude vision) ne fait qu'une chose : classer la photo de la paire dans **3 états**. Tout le reste est une table de décision déterministe (`backend/app/rules.py`).

```
Commande > 60 jours ?          → refus
Photo → IA → état
  neuf   (confiance ≥ 0.6)     → retour QR code → stock neuf     · échange / avoir / remboursement
  porte  (confiance ≥ 0.6)     → retour QR code → déstockage     · avoir / remboursement   (hypothèse : pas de politique écrite dans le cas)
  abime  (confiance ≥ 0.6)     → pas de renvoi (évite 12 € de transport pour la benne) · avoir / remboursement
  confiance < 0.6 ou IA KO     → revue humaine
Bon d'achat = prix payé, disponible immédiatement (piste d'Hélène et Jean-Marc). Échange proposé seulement si motif = taille.
```

## Pages

- `/` produit (guide des tailles, à construire)
- `/retour` parcours ticket client
- `/admin` back-office entrepôt

## Lancer en local

```bash
cd backend && cp .env.example .env && uv run uvicorn app.main:app --reload   # :8000
cd frontend && npm i && npm run dev                                          # :5173
```

Sans `ANTHROPIC_API_KEY`, la vision passe en mode mock déterministe.

Tests : `cd backend && uv run pytest`

## Déploiement

`docker-compose.yml` (Dokploy). Variables : `ANTHROPIC_API_KEY`, `VITE_API_URL` (URL publique du backend, injectée au build), `CORS_ORIGINS`.
