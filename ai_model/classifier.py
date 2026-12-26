"""
CivicPulse AI - Rule-Based & Keyword NLP Issue Classifier
Predicts the civic issue category from complaint title and description.
"""

import re
from typing import Dict, List


CATEGORY_KEYWORDS: Dict[str, List[str]] = {
    "Potholes": [
        "pothole", "potholes", "road", "crater", "asphalt", "pavement",
        "crack", "damaged road", "highway", "street damage", "pit", "bumpy"
    ],
    "Garbage": [
        "garbage", "trash", "waste", "bin", "dustbin", "dumping", "litter",
        "rubbish", "smell", "foul odor", "overflowing bin", "uncollected"
    ],
    "Water Leakage": [
        "water", "leak", "leakage", "leaking", "pipe", "pipeline", "valve",
        "burst", "drinking water", "tap", "water supply", "puddle"
    ],
    "Streetlight": [
        "streetlight", "street light", "lamp", "pole", "light", "bulb",
        "led", "dark", "flickering", "outage", "not working", "night"
    ],
    "Drainage": [
        "drain", "drainage", "sewer", "sewage", "clogged", "blocked",
        "waterlogging", "flooding", "manhole", "stormwater", "overflow"
    ],
}


def _normalize_text(text: str) -> str:
    """Lowercase and normalize whitespace/punctuation for keyword matching."""
    cleaned = re.sub(r"[^a-z0-9\s]", " ", (text or "").lower())
    return re.sub(r"\s+", " ", cleaned).strip()


def classify_issue(title: str, description: str) -> Dict[str, object]:
    """
    Predict the best civic issue category and return a confidence score (0.0 - 1.0).

    Title matches receive a 2x weight compared to description matches because
    complaint titles summarize the core problem.
    """
    norm_title = _normalize_text(title)
    norm_desc = _normalize_text(description)

    scores: Dict[str, int] = {}
    matched_by_category: Dict[str, List[str]] = {}

    for category, keywords in CATEGORY_KEYWORDS.items():
        score = 0
        matched: List[str] = []
        for kw in keywords:
            pattern = r"\b" + re.escape(kw) + r"\b"
            in_title = bool(re.search(pattern, norm_title))
            in_desc = bool(re.search(pattern, norm_desc))
            if in_title:
                score += 2
            if in_desc:
                score += 1
            if in_title or in_desc:
                matched.append(kw)
        scores[category] = score
        matched_by_category[category] = matched

    best_category = max(scores, key=scores.get)
    best_score = scores[best_category]
    total_score = sum(scores.values())

    if best_score == 0:
        return {
            "category": "Potholes",
            "confidence": 0.30,
            "matched_keywords": [],
        }

    # Confidence blends share of total keyword weight and match strength
    dominance = best_score / total_score if total_score > 0 else 0.0
    strength = min(best_score / 5.0, 1.0)
    confidence = round(min(0.45 + 0.35 * dominance + 0.20 * strength, 0.99), 2)

    return {
        "category": best_category,
        "confidence": confidence,
        "matched_keywords": matched_by_category[best_category],
    }
