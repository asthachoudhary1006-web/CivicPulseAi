"""
CivicPulse AI - MySQL Database Connection Helper
Reads credentials from environment variables (.env) with local defaults.
"""

import os
from dotenv import load_dotenv
import mysql.connector
from mysql.connector import Error

load_dotenv()


def get_db_connection():
    """
    Create and return a new MySQL connection to civicpulse_db.
    Raises mysql.connector.Error if connection fails.
    """
    return mysql.connector.connect(
        host=os.getenv("DB_HOST", "localhost"),
        port=int(os.getenv("DB_PORT", "3306")),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", ""),
        database=os.getenv("DB_NAME", "civicpulse_db"),
    )


def test_connection() -> bool:
    """Quick helper to verify database connectivity."""
    conn = None
    try:
        conn = get_db_connection()
        return conn.is_connected()
    except Error:
        return False
    finally:
        if conn and conn.is_connected():
            conn.close()
