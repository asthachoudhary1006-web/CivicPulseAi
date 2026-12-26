"""
CivicPulse AI - Duplicate Complaint Detector
Uses difflib.SequenceMatcher to detect similar existing complaints.
"""

from difflib import SequenceMatcher
from typing import Dict, List, Optional


def _similarity(a: str, b: str) -> float:
    """Return normalized similarity ratio between 0.0 and 1.0."""
    return SequenceMatcher(None, (a or "").lower().strip(), (b or "").lower().strip()).ratio()


def find_duplicate(
    new_issue: Dict[str, str],
    existing_issues: Optional[List[Dict[str, str]]],
    threshold: float = 0.65,
) -> Dict[str, object]:
    """
    Compare a new complaint against existing complaints using title + location
    similarity (with a small category match bonus).
    """
    if not existing_issues:
        return {
            "is_duplicate": False,
            "similarity": 0.0,
            "matched_id": None,
            "matched_title": None,
        }

    new_title = new_issue.get("title", "")
    new_location = new_issue.get("location", "")
    new_category = (new_issue.get("category") or "").lower().strip()

    best_score = 0.0
    best_match: Optional[Dict[str, str]] = None

    for item in existing_issues:
        title_sim = _similarity(new_title, item.get("title", ""))
        loc_sim = _similarity(new_location, item.get("location", ""))
        cat_match = 1.0 if new_category and new_category == (item.get("category") or "").lower().strip() else 0.0

        # Weighted score: title (55%), location (35%), category match (10%)
        combined = (0.55 * title_sim) + (0.35 * loc_sim) + (0.10 * cat_match)
        if combined > best_score:
            best_score = combined
            best_match = item

    rounded_score = round(best_score, 2)
    is_dup = rounded_score >= threshold and best_match is not None

    return {
        "is_duplicate": is_dup,
        "similarity": rounded_score,
        "matched_id": best_match.get("id") if is_dup and best_match else None,
        "matched_title": best_match.get("title") if is_dup and best_match else None,
    }
