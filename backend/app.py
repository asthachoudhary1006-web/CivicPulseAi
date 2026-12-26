"""
CivicPulse AI - Flask REST API (Phase 4)
Connects the frontend UI, Phase 3 AI pipeline, and MySQL database (civicpulse_db).
"""

import hashlib
import hmac
import os
import re
import secrets
import sys
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from mysql.connector import Error

# Ensure project root is on sys.path so ai_model and backend imports work cleanly
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from ai_model.ai_pipeline import analyze_complaint
from backend.db import get_db_connection

FRONTEND_DIR = PROJECT_ROOT / "frontend"
app = Flask(__name__, static_folder=str(FRONTEND_DIR), static_url_path="")
CORS(app)

ALLOWED_STATUSES = {"Submitted", "In Progress", "Resolved"}


# ---------------------------------------------------------------------------
# Password Hashing Helpers (Standard Library PBKDF2-HMAC-SHA256)
# ---------------------------------------------------------------------------
def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100000).hex()
    return f"{salt}:{digest}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt, expected_digest = stored_hash.split(":", 1)
    except ValueError:
        return False
    actual_digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100000).hex()
    return hmac.compare_digest(actual_digest, expected_digest)


# ---------------------------------------------------------------------------
# Serialization & Tracking ID Helpers
# ---------------------------------------------------------------------------
def format_complaint_row(row: dict) -> dict:
    created = row.get("created_at")
    date_str = created.strftime("%Y-%m-%d") if hasattr(created, "strftime") else str(created or "")[:10]
    return {
        "id": row["tracking_id"],
        "title": row["title"],
        "category": row["category_name"],
        "location": row["location"],
        "coordinates": row.get("coordinates") or "",
        "department": row["department_name"],
        "priority": row["priority"],
        "priority_score": row.get("priority_score", 50),
        "ai_confidence": float(row["ai_confidence"]) if row.get("ai_confidence") is not None else None,
        "ai_reason": row.get("ai_reason") or "",
        "is_duplicate": bool(row.get("is_duplicate", False)),
        "status": row["status"],
        "description": row["description"],
        "date": date_str,
        "photo": row.get("photo") or "",
    }


def generate_next_tracking_id(cursor) -> str:
    cursor.execute("SELECT tracking_id FROM complaints")
    max_seq = 1004
    for (tid,) in cursor.fetchall():
        match = re.match(r"^CP-2026-(\d+)$", str(tid or ""))
        if match:
            seq = int(match.group(1))
            if seq > max_seq:
                max_seq = seq
    return f"CP-2026-{max_seq + 1}"


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------
@app.get("/api/health")
def health_check():
    return jsonify({"status": "ok", "service": "CivicPulse AI Flask Backend"})


@app.post("/api/register")
def register_user():
    data = request.get_json(silent=True) or {}
    full_name = (data.get("full_name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    role = (data.get("role") or "citizen").strip().lower()
    city = (data.get("city") or "").strip() or None

    if len(full_name) < 2 or not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email) or len(password) < 4:
        return jsonify({"error": "Provide a valid full_name, email, and password (min 4 chars)."}), 400

    if role not in {"citizen", "admin"}:
        role = "citizen"

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("SELECT id FROM users WHERE email = %s", (email,))
        if cursor.fetchone():
            return jsonify({"error": "An account with this email already exists."}), 409

        pwd_hash = hash_password(password)
        cursor.execute(
            "INSERT INTO users (full_name, email, password_hash, role, city) VALUES (%s, %s, %s, %s, %s)",
            (full_name, email, pwd_hash, role, city),
        )
        conn.commit()
        return jsonify({
            "message": "Registration successful.",
            "user": {"id": cursor.lastrowid, "full_name": full_name, "email": email, "role": role, "city": city},
        }), 201
    except Error as exc:
        return jsonify({"error": f"Database error: {exc}"}), 503
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


@app.post("/api/login")
def login_user():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    requested_role = (data.get("role") or "").strip().lower()

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT id, full_name, email, password_hash, role, city FROM users WHERE email = %s", (email,))
        user = cursor.fetchone()

        if not user or not verify_password(password, user["password_hash"]):
            return jsonify({"error": "Invalid email or password."}), 401

        if requested_role in {"citizen", "admin"} and user["role"] != requested_role:
            return jsonify({"error": f"Account is registered as '{user['role']}', not '{requested_role}'."}), 403

        return jsonify({
            "message": "Login successful.",
            "user": {
                "id": user["id"],
                "full_name": user["full_name"],
                "email": user["email"],
                "role": user["role"],
                "city": user["city"],
            },
        })
    except Error as exc:
        return jsonify({"error": f"Database error: {exc}"}), 503
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


@app.get("/api/complaints")
def list_complaints():
    query = (request.args.get("q") or "").strip()
    status_filter = (request.args.get("status") or "All").strip()

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        sql = """
            SELECT
                c.tracking_id, c.title, c.description, c.location, c.coordinates,
                c.priority, c.priority_score, c.ai_confidence, c.ai_reason, c.is_duplicate,
                c.status, c.created_at,
                cat.name AS category_name,
                d.name AS department_name,
                (SELECT a.file_data FROM attachments a WHERE a.complaint_id = c.id ORDER BY a.id ASC LIMIT 1) AS photo
            FROM complaints c
            JOIN categories cat ON c.category_id = cat.id
            JOIN departments d ON c.department_id = d.id
            WHERE 1=1
        """
        params = []

        if status_filter != "All" and status_filter in ALLOWED_STATUSES:
            sql += " AND c.status = %s"
            params.append(status_filter)

        if query:
            like = f"%{query}%"
            sql += " AND (c.tracking_id LIKE %s OR c.title LIKE %s OR c.location LIKE %s)"
            params.extend([like, like, like])

        sql += " ORDER BY c.id DESC"
        cursor.execute(sql, tuple(params))
        rows = cursor.fetchall()

        return jsonify({"complaints": [format_complaint_row(r) for r in rows]})
    except Error as exc:
        return jsonify({"error": f"Database error: {exc}"}), 503
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


@app.get("/api/complaints/<tracking_id>")
def get_complaint(tracking_id: str):
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT
                c.id AS db_id, c.tracking_id, c.title, c.description, c.location, c.coordinates,
                c.priority, c.priority_score, c.ai_confidence, c.ai_reason, c.is_duplicate,
                c.status, c.created_at,
                cat.name AS category_name,
                d.name AS department_name,
                (SELECT a.file_data FROM attachments a WHERE a.complaint_id = c.id ORDER BY a.id ASC LIMIT 1) AS photo
            FROM complaints c
            JOIN categories cat ON c.category_id = cat.id
            JOIN departments d ON c.department_id = d.id
            WHERE c.tracking_id = %s
            """,
            (tracking_id.strip(),),
        )
        row = cursor.fetchone()
        if not row:
            return jsonify({"error": f"Complaint {tracking_id} not found."}), 404

        cursor.execute(
            "SELECT status, note, changed_by, created_at FROM complaint_logs WHERE complaint_id = %s ORDER BY id ASC",
            (row["db_id"],),
        )
        logs = [
            {
                "status": log["status"],
                "note": log["note"],
                "changed_by": log["changed_by"],
                "created_at": log["created_at"].isoformat() if hasattr(log["created_at"], "isoformat") else str(log["created_at"]),
            }
            for log in cursor.fetchall()
        ]

        complaint_data = format_complaint_row(row)
        complaint_data["logs"] = logs
        return jsonify({"complaint": complaint_data})
    except Error as exc:
        return jsonify({"error": f"Database error: {exc}"}), 503
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


@app.post("/api/complaints")
def create_complaint():
    data = request.get_json(silent=True) or {}
    title = (data.get("title") or "").strip()
    requested_category = (data.get("category") or "").strip()
    location = (data.get("location") or "").strip()
    coordinates = (data.get("coordinates") or "").strip() or None
    description = (data.get("description") or "").strip()
    photo = (data.get("photo") or "").strip()
    user_id = data.get("user_id")

    if len(title) < 5 or len(location) < 3 or len(description) < 10:
        return jsonify({"error": "Title (>=5 chars), location (>=3 chars), and description (>=10 chars) are required."}), 400

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        # Fetch existing complaints for Phase 3 AI duplicate detection
        cursor.execute(
            """
            SELECT c.tracking_id AS id, c.title, c.location, cat.name AS category
            FROM complaints c
            JOIN categories cat ON c.category_id = cat.id
            """
        )
        existing_issues = cursor.fetchall()

        # Run Phase 3 AI Pipeline
        ai_insights = analyze_complaint(
            title=title,
            description=description,
            location=location,
            existing_issues=existing_issues,
        )

        # Respect user-selected category if provided, otherwise use AI predicted category
        final_category = requested_category or ai_insights["predicted_category"]

        cursor.execute("SELECT id, department_id FROM categories WHERE name = %s", (final_category,))
        cat_row = cursor.fetchone()
        if not cat_row:
            cursor.execute("SELECT id, department_id FROM categories ORDER BY id ASC LIMIT 1")
            cat_row = cursor.fetchone()
            final_category = ai_insights["predicted_category"]

        tracking_id = generate_next_tracking_id(cursor)
        priority = ai_insights["priority"]
        priority_score = ai_insights["priority_score"]
        ai_confidence = ai_insights["confidence"]
        ai_reason = ai_insights["priority_reason"][:255]
        is_duplicate = bool(ai_insights["duplicate_check"]["is_duplicate"])

        cursor.execute(
            """
            INSERT INTO complaints
              (tracking_id, user_id, category_id, department_id, title, description, location, coordinates,
               priority, priority_score, ai_confidence, ai_reason, is_duplicate, status)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'Submitted')
            """,
            (
                tracking_id,
                user_id if isinstance(user_id, int) else None,
                cat_row["id"],
                cat_row["department_id"],
                title,
                description,
                location,
                coordinates,
                priority,
                priority_score,
                ai_confidence,
                ai_reason,
                is_duplicate,
            ),
        )
        complaint_db_id = cursor.lastrowid

        cursor.execute(
            "INSERT INTO complaint_logs (complaint_id, status, note, changed_by) VALUES (%s, 'Submitted', %s, 'Citizen Portal')",
            (complaint_db_id, f"Submitted via API. AI priority: {priority} ({priority_score}/100)."),
        )

        if photo:
            cursor.execute(
                "INSERT INTO attachments (complaint_id, file_name, file_data) VALUES (%s, %s, %s)",
                (complaint_db_id, "issue-photo.jpg", photo),
            )

        conn.commit()

        cursor.execute(
            """
            SELECT
                c.tracking_id, c.title, c.description, c.location, c.coordinates,
                c.priority, c.priority_score, c.ai_confidence, c.ai_reason, c.is_duplicate,
                c.status, c.created_at,
                cat.name AS category_name,
                d.name AS department_name
            FROM complaints c
            JOIN categories cat ON c.category_id = cat.id
            JOIN departments d ON c.department_id = d.id
            WHERE c.id = %s
            """,
            (complaint_db_id,),
        )
        saved_row = cursor.fetchone()
        saved_complaint = format_complaint_row(saved_row)
        saved_complaint["photo"] = photo

        return jsonify({
            "message": "Complaint saved to MySQL with AI analysis.",
            "complaint": saved_complaint,
            "ai_insights": ai_insights,
        }), 201
    except Error as exc:
        if conn:
            conn.rollback()
        return jsonify({"error": f"Database error: {exc}"}), 503
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


@app.patch("/api/complaints/<tracking_id>/status")
def update_complaint_status(tracking_id: str):
    data = request.get_json(silent=True) or {}
    new_status = (data.get("status") or "").strip()
    note = (data.get("note") or f"Status updated to {new_status} via Admin Portal.").strip()

    if new_status not in ALLOWED_STATUSES:
        return jsonify({"error": f"Invalid status. Allowed: {sorted(ALLOWED_STATUSES)}"}), 400

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("SELECT id FROM complaints WHERE tracking_id = %s", (tracking_id.strip(),))
        row = cursor.fetchone()
        if not row:
            return jsonify({"error": f"Complaint {tracking_id} not found."}), 404

        cursor.execute("UPDATE complaints SET status = %s WHERE id = %s", (new_status, row["id"]))
        cursor.execute(
            "INSERT INTO complaint_logs (complaint_id, status, note, changed_by) VALUES (%s, %s, %s, 'Municipal Admin')",
            (row["id"], new_status, note[:255]),
        )
        conn.commit()

        return jsonify({
            "message": f"{tracking_id} updated to {new_status}.",
            "tracking_id": tracking_id,
            "status": new_status,
        })
    except Error as exc:
        if conn:
            conn.rollback()
        return jsonify({"error": f"Database error: {exc}"}), 503
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

@app.route("/")
def serve_index():
    return send_from_directory(FRONTEND_DIR, "index.html")

@app.route("/<path:filename>")
def serve_frontend(filename):
    if filename.startswith("api/"):
        return jsonify({"error": "Not found"}), 404
    target = FRONTEND_DIR / filename
    if target.is_file():
        return send_from_directory(FRONTEND_DIR, filename)
    return jsonify({"error": "Not found"}), 404

if __name__ == "__main__":
    port = int(os.getenv("FLASK_PORT", "5000"))
    app.run(host="127.0.0.1", port=port, debug=True)
