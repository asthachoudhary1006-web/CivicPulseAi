"""
CivicPulse AI - Priority Scoring Module
Calculates urgency level (High, Medium, Low), numeric score (1-100), and reason.
"""

from typing import Dict, List


CATEGORY_BASE_SCORE: Dict[str, int] = {
    "Water Leakage": 55,
    "Drainage": 55,
    "Potholes": 50,
    "Streetlight": 45,
    "Garbage": 40,
}

# Safety & urgency keywords that boost complaint priority
URGENCY_BOOSTERS: Dict[str, int] = {
    "accident": 22,
    "sparking": 25,
    "electric shock": 25,
    "open": 16,
    "manhole": 18,
    "flooding": 20,
    "burst": 18,
    "deep": 12,
    "severe": 14,
    "critical": 18,
    "urgent": 15,
    "hazard": 16,
    "unsafe": 14,
    "school": 12,
    "hospital": 15,
    "highway": 12,
    "main road": 10,
    "overflow": 12,
    "dark": 10,
}


def calculate_priority(category: str, description: str) -> Dict[str, object]:
    """
    Compute a numeric priority score (1-100), label (High/Medium/Low), and explanation.
    """
    base_score = CATEGORY_BASE_SCORE.get(category, 45)
    text = (description or "").lower()

    boost = 0
    triggers: List[str] = []
    for keyword, weight in URGENCY_BOOSTERS.items():
        if keyword in text:
            boost += weight
            triggers.append(keyword)

    score = max(1, min(base_score + boost, 100))

    if score >= 70:
        priority = "High"
    elif score >= 45:
        priority = "Medium"
    else:
        priority = "Low"

    if triggers:
        top_triggers = ", ".join(triggers[:3])
        reason = f"Base score ({base_score}) boosted by safety/urgency keywords: {top_triggers}."
    else:
        reason = f"Standard {category} priority based on category baseline ({base_score})."

    return {
        "priority": priority,
        "score": score,
        "reason": reason,
    }
