"""
SantéZig — API REST (Flask + SQLite).

Lancement :
    pip install -r backend/requirements.txt
    python backend/app.py            # http://localhost:5000

Le serveur sert aussi l'application web : ouvrez http://localhost:5000 et
le front-end détecte automatiquement l'API (synchronisation réelle).

Points d'accès :
    GET    /api/health                 état du service
    GET    /api/patients               liste (filtres : centre, status, level)
    GET    /api/patients/<id>          un dossier
    POST   /api/patients               créer un dossier (triage recalculé)
    POST   /api/patients/bulk          synchronisation hors ligne (upsert)
    PATCH  /api/patients/<id>          décision du soignant (niveau, statut, note)
    POST   /api/triage                 calculer un triage sans enregistrer
    GET    /api/stats                  indicateurs agrégés
    GET    /api/voice/status           état des modèles d'IA wolof
    POST   /api/voice/tts              texte wolof → audio WAV (synthèse vocale)
    POST   /api/voice/asr?lang=wo      audio WAV → texte wolof (reconnaissance)
"""
from __future__ import annotations

import json
import os
import re
import sqlite3
import time
import uuid
from pathlib import Path

from flask import Flask, g, jsonify, request, send_from_directory

try:  # exécuté comme module (python -m backend.app) ou comme script
    from .triage import compute_triage
    from . import voice
except ImportError:  # pragma: no cover
    from triage import compute_triage
    import voice

ROOT = Path(__file__).resolve().parent.parent
DB_PATH = Path(os.environ.get("SANTEZIG_DB", Path(__file__).with_name("santezig.db")))
ALLOWED_ORIGINS = {o.strip() for o in os.environ.get("SANTEZIG_CORS", "").split(",") if o.strip()}

CENTRES = {"hrz", "silence", "tilene", "kande"}
STATUSES = {"waiting", "called", "done"}
SYMPTOMS = {"chest", "breath", "bleed", "faint", "fever", "vomit", "pregnant", "chronic"}
MAX_BULK = 500

app = Flask(__name__, static_folder=None)
app.config["MAX_CONTENT_LENGTH"] = 4 * 1024 * 1024  # 4 Mo (une minute d'audio WAV 16 kHz)


# --------------------------------------------------------------------------- #
# Base de données
# --------------------------------------------------------------------------- #
SCHEMA = """
CREATE TABLE IF NOT EXISTS patients (
    id          TEXT PRIMARY KEY,
    ticket      TEXT NOT NULL,
    nom         TEXT NOT NULL,
    age         INTEGER NOT NULL,
    sexe        TEXT,
    cni         TEXT,
    telephone   TEXT,
    centre      TEXT NOT NULL,
    symptoms    TEXT NOT NULL DEFAULT '[]',
    days        INTEGER NOT NULL DEFAULT 0,
    vitals      TEXT NOT NULL DEFAULT '{}',
    details     TEXT,
    ai_level    INTEGER NOT NULL,
    level       INTEGER NOT NULL,
    score       INTEGER NOT NULL,
    reasons     TEXT NOT NULL DEFAULT '[]',
    status      TEXT NOT NULL DEFAULT 'waiting',
    created_at  INTEGER NOT NULL,
    called_at   INTEGER,
    done_at     INTEGER,
    doctor_note TEXT,
    history     TEXT NOT NULL DEFAULT '[]',
    updated_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_patients_queue ON patients (centre, status, level, created_at);
"""


def get_db() -> sqlite3.Connection:
    if "db" not in g:
        g.db = sqlite3.connect(DB_PATH)
        g.db.row_factory = sqlite3.Row
        g.db.execute("PRAGMA journal_mode=WAL")
    return g.db


@app.teardown_appcontext
def close_db(_exc):
    db = g.pop("db", None)
    if db is not None:
        db.close()


def init_db() -> None:
    with sqlite3.connect(DB_PATH) as db:
        db.executescript(SCHEMA)


def row_to_patient(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"], "ticket": row["ticket"], "nom": row["nom"], "age": row["age"],
        "sexe": row["sexe"] or "", "cni": row["cni"] or "", "telephone": row["telephone"] or "",
        "centre": row["centre"], "symptoms": json.loads(row["symptoms"]), "days": row["days"],
        "vitals": json.loads(row["vitals"]), "details": row["details"] or "",
        "aiLevel": row["ai_level"], "level": row["level"], "score": row["score"],
        "reasons": json.loads(row["reasons"]), "status": row["status"],
        "createdAt": row["created_at"], "calledAt": row["called_at"], "doneAt": row["done_at"],
        "doctorNote": row["doctor_note"] or "", "history": json.loads(row["history"]),
        "synced": True,
    }


# --------------------------------------------------------------------------- #
# Validation
# --------------------------------------------------------------------------- #
class ValidationError(ValueError):
    pass


def _digits(value) -> str:
    return re.sub(r"\D", "", str(value or ""))


def now_ms() -> int:
    return int(time.time() * 1000)


def clean_patient(data: dict) -> dict:
    """Valide et normalise un dossier reçu. Le triage IA est recalculé ici."""
    if not isinstance(data, dict):
        raise ValidationError("Dossier invalide.")
    nom = re.sub(r"\s+", " ", str(data.get("nom", ""))).strip()[:80]
    if len(re.sub(r"[^\w]", "", nom)) < 2:
        raise ValidationError("Nom manquant ou trop court.")
    try:
        age = int(data.get("age"))
    except (TypeError, ValueError):
        raise ValidationError("Âge invalide.")
    if not 0 <= age <= 120:
        raise ValidationError("Âge hors limites (0–120).")
    centre = data.get("centre")
    if centre not in CENTRES:
        raise ValidationError("Structure inconnue.")
    cni = _digits(data.get("cni"))
    if cni and len(cni) != 13:
        raise ValidationError("Le numéro CNI doit comporter 13 chiffres.")
    tel = _digits(data.get("telephone"))
    if tel and not re.fullmatch(r"(7[05678]|33)\d{7}", tel):
        raise ValidationError("Numéro de téléphone sénégalais invalide.")
    symptoms = [s for s in (data.get("symptoms") or []) if s in SYMPTOMS]
    vitals = data.get("vitals") or {}
    triage = compute_triage({"age": age, "symptoms": symptoms, "days": data.get("days"), "vitals": vitals})

    level = data.get("level", triage["level"])
    level = level if level in (1, 2, 3) else triage["level"]
    status = data.get("status", "waiting")
    status = status if status in STATUSES else "waiting"
    created = data.get("createdAt") or now_ms()

    return {
        "id": str(data.get("id") or uuid.uuid4()),
        "ticket": str(data.get("ticket") or "")[:12] or f"X-{uuid.uuid4().hex[:4]}",
        "nom": nom, "age": age,
        "sexe": data.get("sexe") if data.get("sexe") in ("F", "M") else "",
        "cni": " ".join(filter(None, [cni[:1], cni[1:4], cni[4:8], cni[8:]])) if cni else "",
        "telephone": tel, "centre": centre, "symptoms": symptoms,
        "days": max(0, int(_digits(data.get("days")) or 0)),
        "vitals": {k: vitals.get(k) for k in ("temp", "pulse", "spo2")},
        "details": str(data.get("details") or "")[:600],
        "aiLevel": triage["level"], "level": level, "score": triage["score"], "reasons": triage["reasons"],
        "status": status, "createdAt": int(created),
        "calledAt": data.get("calledAt"), "doneAt": data.get("doneAt"),
        "doctorNote": str(data.get("doctorNote") or "")[:1000],
        "history": data.get("history") if isinstance(data.get("history"), list) else [],
    }


def upsert(db: sqlite3.Connection, p: dict) -> None:
    db.execute(
        """
        INSERT INTO patients (id, ticket, nom, age, sexe, cni, telephone, centre, symptoms, days, vitals,
            details, ai_level, level, score, reasons, status, created_at, called_at, done_at, doctor_note,
            history, updated_at)
        VALUES (:id, :ticket, :nom, :age, :sexe, :cni, :telephone, :centre, :symptoms, :days, :vitals,
            :details, :aiLevel, :level, :score, :reasons, :status, :createdAt, :calledAt, :doneAt, :doctorNote,
            :history, :updatedAt)
        ON CONFLICT(id) DO UPDATE SET
            level=excluded.level, status=excluded.status, called_at=excluded.called_at,
            done_at=excluded.done_at, doctor_note=excluded.doctor_note, history=excluded.history,
            updated_at=excluded.updated_at
        """,
        {
            **p,
            "symptoms": json.dumps(p["symptoms"]), "vitals": json.dumps(p["vitals"]),
            "reasons": json.dumps(p["reasons"]), "history": json.dumps(p["history"]),
            "updatedAt": now_ms(),
        },
    )


# --------------------------------------------------------------------------- #
# Routes API
# --------------------------------------------------------------------------- #
def error(message: str, status: int = 400):
    return jsonify({"error": message}), status


@app.errorhandler(ValidationError)
def on_validation_error(exc):
    return error(str(exc), 422)


@app.after_request
def security_headers(resp):
    resp.headers.setdefault("X-Content-Type-Options", "nosniff")
    resp.headers.setdefault("Referrer-Policy", "same-origin")
    resp.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
    origin = request.headers.get("Origin")
    if origin and origin in ALLOWED_ORIGINS:
        resp.headers["Access-Control-Allow-Origin"] = origin
        resp.headers["Access-Control-Allow-Methods"] = "GET, POST, PATCH, OPTIONS"
        resp.headers["Access-Control-Allow-Headers"] = "Content-Type"
        resp.headers["Vary"] = "Origin"
    if request.path.startswith("/api/"):
        resp.headers.setdefault("Cache-Control", "no-store")
    return resp


@app.route("/api/<path:_any>", methods=["OPTIONS"])
def preflight(_any):
    return "", 204


@app.get("/api/health")
def health():
    return jsonify({"service": "santezig", "status": "ok", "version": "3.0.0"})


@app.get("/api/patients")
def list_patients():
    clauses, params = [], []
    for field, column, allowed in (("centre", "centre", CENTRES), ("status", "status", STATUSES)):
        value = request.args.get(field)
        if value:
            if value not in allowed:
                return error(f"Filtre {field} invalide.")
            clauses.append(f"{column} = ?")
            params.append(value)
    if request.args.get("level") in ("1", "2", "3"):
        clauses.append("level = ?")
        params.append(int(request.args["level"]))
    where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    rows = get_db().execute(
        f"SELECT * FROM patients {where} ORDER BY CASE status WHEN 'called' THEN 0 WHEN 'waiting' THEN 1 ELSE 2 END, level, created_at",
        params,
    ).fetchall()
    return jsonify({"patients": [row_to_patient(r) for r in rows]})


@app.get("/api/patients/<pid>")
def get_patient(pid):
    row = get_db().execute("SELECT * FROM patients WHERE id = ?", (pid,)).fetchone()
    return jsonify(row_to_patient(row)) if row else error("Dossier introuvable.", 404)


@app.post("/api/patients")
def create_patient():
    p = clean_patient(request.get_json(silent=True) or {})
    if not p["history"]:
        p["history"] = [{"at": p["createdAt"], "type": "created", "level": p["aiLevel"]}]
    db = get_db()
    upsert(db, p)
    db.commit()
    return jsonify({**p, "synced": True}), 201


@app.post("/api/patients/bulk")
def bulk_patients():
    body = request.get_json(silent=True) or {}
    items = body.get("patients")
    if not isinstance(items, list) or len(items) > MAX_BULK:
        return error(f"Liste « patients » attendue (au plus {MAX_BULK}).")
    db = get_db()
    saved, rejected = [], []
    for item in items:
        try:
            p = clean_patient(item)
            upsert(db, p)
            saved.append(p["id"])
        except ValidationError as exc:
            rejected.append({"id": (item or {}).get("id"), "error": str(exc)})
    db.commit()
    return jsonify({"saved": saved, "rejected": rejected})


@app.patch("/api/patients/<pid>")
def update_patient(pid):
    db = get_db()
    row = db.execute("SELECT * FROM patients WHERE id = ?", (pid,)).fetchone()
    if not row:
        return error("Dossier introuvable.", 404)
    p = row_to_patient(row)
    body = request.get_json(silent=True) or {}
    t = now_ms()

    if "level" in body:
        level = body["level"]
        if level not in (1, 2, 3):
            return error("Niveau invalide (1, 2 ou 3).")
        note = str(body.get("reason") or "").strip()
        if level != p["level"]:
            if not note:
                return error("Toute correction de niveau doit être justifiée (champ « reason »).", 422)
            p["history"].append({"at": t, "type": "reclassified", "from": p["level"], "to": level, "note": note[:160]})
            p["level"] = level
    if "status" in body:
        status = body["status"]
        if status not in STATUSES:
            return error("Statut invalide.")
        if status == "called" and p["status"] != "called":
            p["calledAt"] = p["calledAt"] or t
            p["history"].append({"at": t, "type": "called"})
        if status == "done" and p["status"] != "done":
            p["calledAt"] = p["calledAt"] or t
            p["doneAt"] = t
            p["history"].append({"at": t, "type": "done"})
        p["status"] = status
    if "doctorNote" in body:
        p["doctorNote"] = str(body["doctorNote"] or "")[:1000]
        p["history"].append({"at": t, "type": "note"})

    upsert(db, p)
    db.commit()
    return jsonify(p)


@app.post("/api/triage")
def triage_only():
    return jsonify(compute_triage(request.get_json(silent=True) or {}))


@app.get("/api/stats")
def stats():
    db = get_db()
    total = db.execute("SELECT COUNT(*) FROM patients").fetchone()[0]
    by_level = {str(l): c for l, c in db.execute("SELECT level, COUNT(*) FROM patients GROUP BY level")}
    by_status = {s: c for s, c in db.execute("SELECT status, COUNT(*) FROM patients GROUP BY status")}
    by_centre = {c: n for c, n in db.execute("SELECT centre, COUNT(*) FROM patients GROUP BY centre")}
    avg = db.execute(
        "SELECT AVG((called_at - created_at) / 60000.0) FROM patients WHERE called_at IS NOT NULL"
    ).fetchone()[0]
    corrected = db.execute("SELECT COUNT(*) FROM patients WHERE level != ai_level").fetchone()[0]
    return jsonify({
        "total": total, "byLevel": by_level, "byStatus": by_status, "byCentre": by_centre,
        "avgWaitMinutes": round(avg, 1) if avg is not None else None,
        "aiCorrectionRate": round(corrected / total, 3) if total else None,
    })


# --------------------------------------------------------------------------- #
# Voix wolof (modèles d'IA ouverts, voir backend/voice.py)
# --------------------------------------------------------------------------- #
@app.get("/api/voice/status")
def voice_status():
    return jsonify(voice.status())


@app.post("/api/voice/tts")
def voice_tts():
    body = request.get_json(silent=True) or {}
    if body.get("lang", "wo") != "wo":
        return error("Seul le wolof est pris en charge par la synthèse du serveur.")
    try:
        data = voice.speak_wav(body.get("text", ""))
    except ValueError as exc:
        return error(str(exc), 422)
    except voice.VoiceUnavailable as exc:
        return error(str(exc), 503)
    resp = app.response_class(data, mimetype="audio/wav")
    resp.headers["Cache-Control"] = "private, max-age=86400"
    return resp


@app.post("/api/voice/asr")
def voice_asr():
    if request.args.get("lang", "wo") != "wo":
        return error("Seul le wolof est pris en charge par la reconnaissance du serveur.")
    data = request.get_data(cache=False)
    if not data:
        return error("Audio manquant (WAV PCM 16 bits attendu).")
    try:
        text = voice.transcribe_wav(data)
    except ValueError as exc:
        return error(str(exc), 422)
    except voice.VoiceUnavailable as exc:
        return error(str(exc), 503)
    return jsonify({"text": text, "model": voice.get_asr().name})


# --------------------------------------------------------------------------- #
# Application web (fichiers statiques)
# --------------------------------------------------------------------------- #
STATIC_OK = re.compile(r"^(index\.html|sw\.js|manifest\.webmanifest|assets/.+)$")


@app.get("/")
def index():
    return send_from_directory(ROOT, "index.html")


@app.get("/<path:path>")
def static_files(path):
    if not STATIC_OK.match(path) or ".." in path:
        return error("Introuvable.", 404)
    return send_from_directory(ROOT, path)


init_db()

if __name__ == "__main__":
    host, port = os.environ.get("HOST", "127.0.0.1"), int(os.environ.get("PORT", 5000))
    try:  # serveur de production multi-fils, si installé (recommandé)
        from waitress import serve

        print(f"SantéZig : http://{host}:{port} (serveur Waitress)")
        serve(app, host=host, port=port, threads=8)
    except ImportError:  # pragma: no cover
        app.run(host=host, port=port, debug=False, threaded=True)
