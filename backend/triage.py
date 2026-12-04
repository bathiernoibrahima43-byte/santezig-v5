"""
Moteur de triage SantéZig — implémentation Python.

Strictement identique à assets/js/core/triage.js : les deux sont vérifiés
avec les mêmes cas de test (tests/triage-cases.json). Le serveur recalcule
le niveau proposé par l'IA pour chaque dossier reçu, afin qu'un client
modifié ne puisse pas falsifier la proposition initiale.

Outil d'aide à l'orientation, pas un dispositif médical : le niveau final
est toujours confirmé ou corrigé par un soignant.
"""
from __future__ import annotations

import math
from typing import Any, Iterable

RED_FLAG_SYMPTOMS = ("chest", "breath", "bleed", "faint")
PRIORITY_SYMPTOMS = ("fever", "pregnant", "vomit", "chronic")
PLAUSIBLE = {"temp": (30, 45), "pulse": (20, 250), "spo2": (50, 100)}
LEVEL_CODES = {1: "URGENT", 2: "PRIORITAIRE", 3: "ROUTINE"}


def to_vital(value: Any, kind: str) -> float | None:
    """Convertit une constante saisie ; renvoie None si absente ou aberrante."""
    if value is None or value == "":
        return None
    try:
        n = float(str(value).replace(",", "."))
    except (TypeError, ValueError):
        return None
    if not math.isfinite(n):
        return None
    lo, hi = PLAUSIBLE[kind]
    return n if lo <= n <= hi else None


def _num(value: Any, default: float) -> float:
    try:
        n = float(value)
        return n if math.isfinite(n) else default
    except (TypeError, ValueError):
        return default


def compute_triage(data: dict) -> dict:
    age = _num(data.get("age"), 30)
    symptoms = set(data.get("symptoms") or [])
    days = _num(data.get("days"), 0) or 0
    vitals = data.get("vitals") or {}
    temp = to_vital(data.get("temp", vitals.get("temp")), "temp")
    pulse = to_vital(data.get("pulse", vitals.get("pulse")), "pulse")
    spo2 = to_vital(data.get("spo2", vitals.get("spo2")), "spo2")

    reasons: list[dict] = []

    def add(level: int, key: str, v: float | None = None) -> None:
        r: dict = {"level": level, "key": key}
        if v is not None:
            r["params"] = {"v": int(v) if float(v).is_integer() else v}
        reasons.append(r)

    # Niveau 1 : drapeaux rouges
    for s in RED_FLAG_SYMPTOMS:
        if s in symptoms:
            add(1, s)
    if temp is not None and temp >= 39.8:
        add(1, "tempVeryHigh", temp)
    if temp is not None and temp < 35:
        add(1, "tempLow", temp)
    if pulse is not None and (pulse >= 130 or pulse <= 45):
        add(1, "pulseCritical", pulse)
    if spo2 is not None and spo2 < 92:
        add(1, "spo2Low", spo2)
    if age < 1 and ("fever" in symptoms or (temp is not None and temp >= 38)):
        add(1, "infantFever")

    # Niveau 2 : prioritaire
    for s in PRIORITY_SYMPTOMS:
        if s in symptoms:
            add(2, s)
    if temp is not None and 38.5 <= temp < 39.8:
        add(2, "tempHigh", temp)
    if age <= 6:
        add(2, "youngChild", age)
    if age >= 65:
        add(2, "elderly", age)
    if days >= 4:
        add(2, "longDuration", days)
    if pulse is not None and 110 <= pulse < 130:
        add(2, "pulseHigh", pulse)
    if spo2 is not None and 92 <= spo2 < 95:
        add(2, "spo2Borderline", spo2)

    level = min((r["level"] for r in reasons), default=3)
    same = sum(1 for r in reasons if r["level"] == level)
    others = len(reasons) - same
    base = {1: 82, 2: 48, 3: 14}[level]
    cap = {1: 100, 2: 78, 3: 38}[level]
    score = min(base + max(0, same - 1) * 6 + others * 2, cap)
    reasons.sort(key=lambda r: r["level"])
    return {"level": level, "code": LEVEL_CODES[level], "score": score, "reasons": reasons}


def by_priority(patients: Iterable[dict]) -> list[dict]:
    """Ordre de passage : niveau, puis heure d'arrivée."""
    return sorted(patients, key=lambda p: (p.get("level", 3), p.get("createdAt", 0)))
