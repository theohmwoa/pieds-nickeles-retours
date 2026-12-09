# CLAUDE.md

Hackathon project (90 min). Case: `docs/Le_cimetiere_des_retours_Paris_PARTICIPANTS.html`.

- `backend/` FastAPI (uv, Python 3.12). Business rules live ONLY in `app/rules.py` (pure, unit-tested in `tests/`). `app/vision.py` is the only LLM call: LangChain structured output constrained to `ShoeCondition` (neuf / porte / abime). Do not add new AI output types; add rules instead.
- `frontend/` Vite + React + TS + react-router. API client and shared types in `src/api.ts`. Pages in `src/pages/`.
- Demo data is hardcoded in `backend/app/data.py`; tickets are in memory.
- Image placeholders: https://placehold.co/600x400
- Commands: `uv run pytest`, `uv run uvicorn app.main:app --reload`, `npm run dev`, `npm run build`.
- Commits: never mention Claude / AI co-authorship.
