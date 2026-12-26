"""
CivicPulse AI - Unified AI Analysis Pipeline
Combines classification, priority scoring, department routing, and duplicate detection.
"""

import json
from typing import Dict, List, Optional

try:
    # Works when imported as a package: from ai_model.ai_pipeline import analyze_complaint
    from ai_model.classifier import classify_issue
    from ai_model.priority import calculate_priority
    from ai_model.duplicate_check import find_duplicate
    from ai_model.router import route_department
except ImportError:
    # Works when run directly: python ai_model/ai_pipeline.py
    from classifier import classify_issue
    from priority import calculate_priority
    from duplicate_check import find_duplicate
    from router import route_department


def analyze_complaint(
    title: str,
    description: str,
    location: str,
    existing_issues: Optional[List[Dict[str, str]]] = None,
) -> Dict[str, object]:
    """
    Run the full CivicPulse AI pipeline on a single civic complaint
    and return a clean JSON-serializable dictionary.
    """
    existing = existing_issues if existing_issues is not None else []

    classification = classify_issue(title, description)
    predicted_category = str(classification["category"])

    priority_info = calculate_priority(predicted_category, description)
    assigned_department = route_department(predicted_category)

    duplicate_info = find_duplicate(
        {
            "title": title,
            "location": location,
            "category": predicted_category,
        },
        existing,
    )

    return {
        "input": {
            "title": title,
            "location": location,
        },
        "predicted_category": predicted_category,
        "confidence": classification["confidence"],
        "matched_keywords": classification["matched_keywords"],
        "priority": priority_info["priority"],
        "priority_score": priority_info["score"],
        "priority_reason": priority_info["reason"],
        "assigned_department": assigned_department,
        "duplicate_check": duplicate_info,
    }


if __name__ == "__main__":
    sample_existing = [
        {
            "id": "CP-2026-1001",
            "title": "Deep Pothole - MG Road",
            "location": "MG Road, Near Central Bus Stand",
            "category": "Potholes",
        },
        {
            "id": "CP-2026-1003",
            "title": "Water Pipeline Leak - Ward 5",
            "location": "Ward 5, 4th Cross Lakeview Layout",
            "category": "Water Leakage",
        },
        {
            "id": "CP-2026-1004",
            "title": "Streetlight Outage - Lane 3",
            "location": "Lane 3, Shanti Nagar",
            "category": "Streetlight",
        },
    ]

    test_complaints = [
        {
            "title": "Deep pothole near Central Bus Stand on MG Road",
            "description": "Severe crater causing two-wheeler accident risk during evening traffic.",
            "location": "MG Road, Near Central Bus Stand",
        },
        {
            "title": "Clogged storm drain flooding school gate",
            "description": "Open drainage grate is blocked with plastic waste and flooding the main road outside the school.",
            "location": "Station Road, Near Public School",
        },
        {
            "title": "Overflowing garbage dustbin near park",
            "description": "Uncollected trash and foul odor outside the east park entrance.",
            "location": "Green Park East Gate, Ward 7",
        },
    ]

    print("=== CivicPulse AI Phase 3 Pipeline Demo ===\n")
    for idx, complaint in enumerate(test_complaints, start=1):
        result = analyze_complaint(
            title=complaint["title"],
            description=complaint["description"],
            location=complaint["location"],
            existing_issues=sample_existing,
        )
        print(f"--- Sample Complaint #{idx} ---")
        print(json.dumps(result, indent=2))
        print()
