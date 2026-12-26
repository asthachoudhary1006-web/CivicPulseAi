"""
CivicPulse AI - Automatic Department Router
Maps each predicted civic issue category to its responsible municipal department.
"""

from typing import Dict


DEPARTMENT_MAP: Dict[str, str] = {
    "Potholes": "Roads & Infrastructure",
    "Garbage": "Sanitation & Waste",
    "Water Leakage": "Water Supply",
    "Streetlight": "Electrical & Lighting",
    "Drainage": "Drainage & Sewage",
}


def route_department(category: str) -> str:
    """Return the exact municipal department responsible for the given category."""
    return DEPARTMENT_MAP.get(category, "General Municipal Cell")
