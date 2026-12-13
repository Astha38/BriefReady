import json
import os
import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from app.schemas import AnalysisResult, SavedAnalysisRecord, SavedAnalysisSummary

DEFAULT_DB_PATH = Path(__file__).resolve().parent.parent / "briefready.db"


def get_db_path() -> Path:
    configured = os.getenv("BRIEFREADY_DB_PATH", "").strip()
    return Path(configured) if configured else DEFAULT_DB_PATH


def _connect() -> sqlite3.Connection:
    db_path = get_db_path()
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    """Create the analyses table if it does not already exist."""
    with _connect() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS analyses (
                id TEXT PRIMARY KEY,
                project_name TEXT NOT NULL,
                category TEXT,
                message TEXT NOT NULL,
                result_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.commit()


def save_analysis(
    project_name: str,
    category: Optional[str],
    message: str,
    result: AnalysisResult,
) -> tuple[str, str]:
    """Persist an analysis result and return (id, created_at)."""
    init_db()
    analysis_id = uuid.uuid4().hex[:12]
    created_at = datetime.now(timezone.utc).isoformat()
    enriched = result.model_copy(update={"id": analysis_id, "created_at": created_at})
    with _connect() as conn:
        conn.execute(
            """
            INSERT INTO analyses (id, project_name, category, message, result_json, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                analysis_id,
                project_name,
                category,
                message,
                enriched.model_dump_json(),
                created_at,
            ),
        )
        conn.commit()
    return analysis_id, created_at


def list_analyses(limit: int = 50) -> list[SavedAnalysisSummary]:
    """Return recent saved analyses ordered newest-first."""
    init_db()
    with _connect() as conn:
        rows = conn.execute(
            """
            SELECT id, project_name, category, result_json, created_at
            FROM analyses
            ORDER BY created_at DESC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()

    summaries: list[SavedAnalysisSummary] = []
    for row in rows:
        data = json.loads(row["result_json"])
        reqs = data.get("requirements", [])
        summaries.append(
            SavedAnalysisSummary(
                id=row["id"],
                project_name=row["project_name"],
                category=row["category"],
                created_at=row["created_at"],
                requirement_count=len(reqs),
                confirmed_count=sum(1 for r in reqs if r.get("status") == "confirmed"),
                open_count=sum(1 for r in reqs if r.get("status") != "confirmed"),
                question_count=len(data.get("clarification_questions", [])),
            )
        )
    return summaries


def get_analysis(analysis_id: str) -> Optional[SavedAnalysisRecord]:
    """Fetch a single saved analysis by ID."""
    init_db()
    with _connect() as conn:
        row = conn.execute(
            """
            SELECT id, project_name, category, message, result_json, created_at
            FROM analyses
            WHERE id = ?
            """,
            (analysis_id,),
        ).fetchone()

    if row is None:
        return None

    result = AnalysisResult.model_validate_json(row["result_json"])
    return SavedAnalysisRecord(
        id=row["id"],
        project_name=row["project_name"],
        category=row["category"],
        message=row["message"],
        created_at=row["created_at"],
        result=result,
    )


def delete_analysis(analysis_id: str) -> bool:
    """Delete a saved analysis by ID. Returns True if a row was removed."""
    init_db()
    with _connect() as conn:
        cursor = conn.execute("DELETE FROM analyses WHERE id = ?", (analysis_id,))
        conn.commit()
        return cursor.rowcount > 0
