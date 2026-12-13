# BriefReady

BriefReady converts raw, unstructured client messages into evidence-verified project requirements, structured project briefs, and prioritized clarification checklists.

## Architecture

- **Backend (`backend/`)**: FastAPI + Pydantic + Anthropic Claude + SQLite persistence
  - `app/pipeline/evidence.py` — Verbatim quote matching (case/whitespace/smart-quote normalized, plus `...` multi-part conflict quotes)
  - `app/pipeline/validator.py` — Requirement verification (`evidence_verified`) and deterministic conflict detection
  - `app/pipeline/questions.py` — Clarification question validation, deduplication, and priority sorting
  - `app/pipeline/brief.py` — Structured `Brief` builder mapping confirmed, unclear, and missing items
  - `app/pipeline/analyzer.py` — Orchestrates LLM extraction with retry feedback on unverified quotes
  - `app/db.py` — Local SQLite storage (`briefready.db`) for saved analyses
  - `app/auth.py` — Optional `X-API-Key` verification via `BRIEFREADY_API_KEY`
- **Frontend (`frontend/`)**: React + Vite workspace
  - Raw client message editor & interactive quote highlighter
  - Filterable Requirements view with verification status badges
  - Structured Project Brief with Markdown and JSON export
  - Clarification Questions checklist with live client follow-up email builder
  - Saved Briefs history drawer

## Running Locally

### 1. Backend
```bash
cd backend
pip install -r requirements.txt
# Set ANTHROPIC_API_KEY in backend/.env
uvicorn app.main:app --reload --port 8000
```

Run tests:
```bash
cd backend
python -m pytest -v
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.
