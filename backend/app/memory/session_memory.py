import json
import sqlite3
from datetime import datetime
from typing import Any, Dict, List, Optional

DB_PATH = "careerpilot.db"

def init_memory_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    # Session memory: key-value storage linked to session and user
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS session_memory (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            session_id TEXT NOT NULL,
            user_id INTEGER NOT NULL,
            key TEXT NOT NULL,
            value TEXT,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(session_id, user_id, key)
        )
    """)
    # Career memory: long-term preferences and history
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS career_memory (
            user_id INTEGER PRIMARY KEY,
            preferred_role TEXT,
            preferred_location TEXT,
            preferred_salary TEXT,
            last_resume_score INTEGER,
            weak_topics TEXT, -- JSON string of list
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    conn.commit()
    conn.close()

init_memory_db()

class MemoryManager:
    @staticmethod
    def get_connection():
        conn = sqlite3.connect(DB_PATH)
        conn.row_factory = sqlite3.Row
        return conn

    @classmethod
    def set_session_value(cls, session_id: str, user_id: int, key: str, value: Any):
        conn = cls.get_connection()
        val_str = json.dumps(value)
        conn.execute("""
            INSERT INTO session_memory (session_id, user_id, key, value, updated_at)
            VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
            ON CONFLICT(session_id, user_id, key) DO UPDATE SET
                value = excluded.value,
                updated_at = CURRENT_TIMESTAMP
        """, (session_id, user_id, key, val_str))
        conn.commit()
        conn.close()

    @classmethod
    def get_session_value(cls, session_id: str, user_id: int, key: str) -> Optional[Any]:
        conn = cls.get_connection()
        row = conn.execute("""
            SELECT value FROM session_memory 
            WHERE session_id = ? AND user_id = ? AND key = ?
        """, (session_id, user_id, key)).fetchone()
        conn.close()
        if row:
            return json.loads(row["value"])
        return None

    @classmethod
    def clear_session(cls, session_id: str, user_id: int):
        conn = cls.get_connection()
        conn.execute("DELETE FROM session_memory WHERE session_id = ? AND user_id = ?", (session_id, user_id))
        conn.commit()
        conn.close()

    @classmethod
    def update_career_memory(cls, user_id: int, role: str = None, location: str = None, salary: str = None, score: int = None, weak_topics: List[str] = None):
        conn = cls.get_connection()
        
        # Check if record exists
        row = conn.execute("SELECT * FROM career_memory WHERE user_id = ?", (user_id,)).fetchone()
        
        if row:
            # Update provided values
            new_role = role if role is not None else row["preferred_role"]
            new_loc = location if location is not None else row["preferred_location"]
            new_sal = salary if salary is not None else row["preferred_salary"]
            new_score = score if score is not None else row["last_resume_score"]
            
            if weak_topics is not None:
                # Merge or replace weak topics
                existing = json.loads(row["weak_topics"]) if row["weak_topics"] else []
                # Keep unique topics
                merged = list(set(existing + weak_topics))
                new_weak = json.dumps(merged)
            else:
                new_weak = row["weak_topics"]
                
            conn.execute("""
                UPDATE career_memory SET
                    preferred_role = ?,
                    preferred_location = ?,
                    preferred_salary = ?,
                    last_resume_score = ?,
                    weak_topics = ?,
                    updated_at = CURRENT_TIMESTAMP
                WHERE user_id = ?
            """, (new_role, new_loc, new_sal, new_score, new_weak, user_id))
        else:
            # Insert new record
            conn.execute("""
                INSERT INTO career_memory (user_id, preferred_role, preferred_location, preferred_salary, last_resume_score, weak_topics, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
            """, (user_id, role, location, salary, score, json.dumps(weak_topics or [])))
            
        conn.commit()
        conn.close()

    @classmethod
    def get_career_memory(cls, user_id: int) -> Dict[str, Any]:
        conn = cls.get_connection()
        row = conn.execute("SELECT * FROM career_memory WHERE user_id = ?", (user_id,)).fetchone()
        
        # Also check if user profile has preferences, to fall back on
        user_row = conn.execute("SELECT preferred_role, preferred_location, preferred_salary FROM users WHERE id = ?", (user_id,)).fetchone()
        conn.close()
        
        fallback_role = user_row["preferred_role"] if user_row else ""
        fallback_loc = user_row["preferred_location"] if user_row else ""
        fallback_sal = user_row["preferred_salary"] if user_row else ""
        
        if row:
            return {
                "preferred_role": row["preferred_role"] or fallback_role,
                "preferred_location": row["preferred_location"] or fallback_loc,
                "preferred_salary": row["preferred_salary"] or fallback_sal,
                "last_resume_score": row["last_resume_score"],
                "weak_topics": json.loads(row["weak_topics"]) if row["weak_topics"] else []
            }
        
        return {
            "preferred_role": fallback_role,
            "preferred_location": fallback_loc,
            "preferred_salary": fallback_sal,
            "last_resume_score": 0,
            "weak_topics": []
        }
