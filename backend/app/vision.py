"""Classification de la photo via LangChain. Sortie contrainte à 3 états (ShoeCondition)."""

import base64
import hashlib

from langchain_core.messages import HumanMessage, SystemMessage

from .config import settings
from .models import ImageAnalysis, ShoeCondition

SYSTEM_PROMPT = """Tu es contrôleur qualité au quai retours d'une marque de sneakers.
Classe l'état de la paire visible sur la photo dans UNE seule catégorie :
- neuf : aucune trace d'usage, semelle propre, peut repartir en stock neuf.
- porte : traces d'usage légères (semelle un peu marquée, plis), revendable en déstockage.
- abime : boue, taches, usure nette, dégâts, ou paire invendable.
Si la photo ne montre pas une chaussure ou est inexploitable, mets une confiance basse (< 0.3).
Réponds uniquement avec la structure demandée."""


def _mock_analysis(image: bytes) -> ImageAnalysis:
    """Classifieur déterministe pour la démo sans clé API."""
    states = list(ShoeCondition)
    pick = states[int(hashlib.sha256(image).hexdigest(), 16) % len(states)]
    return ImageAnalysis(condition=pick, confidence=0.9, observations="Analyse simulée (mode démo, pas de clé API).")


def analyze_image(image: bytes, mime_type: str) -> ImageAnalysis:
    if not settings.anthropic_api_key:
        return _mock_analysis(image)

    from langchain_anthropic import ChatAnthropic

    llm = ChatAnthropic(model=settings.vision_model, api_key=settings.anthropic_api_key, temperature=0, max_tokens=512)
    structured = llm.with_structured_output(ImageAnalysis)
    b64 = base64.b64encode(image).decode()
    return structured.invoke(
        [
            SystemMessage(content=SYSTEM_PROMPT),
            HumanMessage(
                content=[
                    {"type": "image", "source_type": "base64", "data": b64, "mime_type": mime_type},
                    {"type": "text", "text": "Classe l'état de cette paire."},
                ]
            ),
        ]
    )
