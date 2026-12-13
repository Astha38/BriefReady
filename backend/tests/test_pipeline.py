import pytest
from fastapi import HTTPException

from app import auth, db, main
from app.pipeline import analyzer
from app.pipeline.brief import build_brief
from app.schemas import AnalyzeRequest, Category, Requirement, Status

SAMPLE_MSG = (
    "We want a client portal where our customers can log in, view invoices, "
    "and download PDF receipts. We want it live in 6 weeks and our budget is $8,000. "
    "Design should feel clean and modern."
)


def test_build_brief_maps_categories_and_statuses():
    reqs = [
        Requirement(
            requirement="Self-service invoice portal",
            category=Category.objective,
            status=Status.confirmed,
            evidence="client portal where our customers can log in",
            explanation="Primary project goal.",
            evidence_verified=True,
        ),
        Requirement(
            requirement="PDF receipt downloads",
            category=Category.functional,
            status=Status.confirmed,
            evidence="download PDF receipts",
            explanation="Core user capability.",
            evidence_verified=True,
        ),
        Requirement(
            requirement="6-week delivery",
            category=Category.timeline,
            status=Status.confirmed,
            evidence="live in 6 weeks",
            explanation="Requested timeline.",
            evidence_verified=True,
        ),
        Requirement(
            requirement="Clean modern aesthetic",
            category=Category.design,
            status=Status.unclear,
            evidence="clean and modern",
            explanation="Needs brand colors and typography.",
            evidence_verified=True,
        ),
        Requirement(
            requirement="Billing system integration",
            category=Category.integration,
            status=Status.missing,
            evidence=None,
            explanation="No invoicing provider specified.",
        ),
    ]
    brief = build_brief("Client wants an invoice portal.", reqs)
    assert brief.project_overview == "Client wants an invoice portal."
    assert brief.objectives == ["Self-service invoice portal"]
    assert brief.functional_requirements == ["PDF receipt downloads"]
    assert brief.deadline_and_budget == ["6-week delivery"]
    assert len(brief.unresolved_requirements) == 1
    assert len(brief.to_be_confirmed) == 1


def test_run_analysis_retries_unverified_quote_and_drops_orphan_question(monkeypatch):
    calls = []

    def fake_analyze(project_name, category, message, feedback=None):
        calls.append(feedback)
        if len(calls) == 1:
            return {
                "overview": "Client wants an invoice portal.",
                "requirements": [
                    {
                        "requirement": "View invoices",
                        "category": "functional",
                        "status": "confirmed",
                        "evidence": "view invoices",
                        "explanation": "Explicitly requested.",
                        "confidence": "high",
                    },
                    {
                        "requirement": "Stripe integration",
                        "category": "integration",
                        "status": "confirmed",
                        "evidence": "connect to Stripe API",
                        "explanation": "Payment integration.",
                        "confidence": "medium",
                    },
                ],
                "clarification_questions": [],
            }
        return {
            "overview": "Client wants an invoice portal.",
            "requirements": [
                {
                    "requirement": "View invoices",
                    "category": "functional",
                    "status": "confirmed",
                    "evidence": "view invoices",
                    "explanation": "Explicitly requested.",
                    "confidence": "high",
                },
                {
                    "requirement": "Invoicing data source",
                    "category": "integration",
                    "status": "missing",
                    "evidence": None,
                    "explanation": "Client did not specify where invoices come from.",
                    "confidence": "high",
                },
            ],
            "clarification_questions": [
                {
                    "question": "Which accounting system stores your invoices?",
                    "priority": "high",
                    "related_requirement": "Invoicing data source",
                },
                {
                    "question": "Should invoices be paginated?",
                    "priority": "low",
                    "related_requirement": "View invoices",
                },
            ],
        }

    monkeypatch.setattr(analyzer, "analyze_message", fake_analyze)

    result = analyzer.run_analysis(
        AnalyzeRequest(project_name="Portal", message=SAMPLE_MSG, category="Web App")
    )
    assert len(calls) == 2
    assert calls[1] is not None
    assert len(result.requirements) == 2
    assert len(result.clarification_questions) == 1
    assert result.clarification_questions[0].related_requirement == "Invoicing data source"
    assert any("Dropped a question" in w for w in result.warnings)


def test_api_analyze_persists_and_lists_history(tmp_path, monkeypatch):
    monkeypatch.setenv("BRIEFREADY_DB_PATH", str(tmp_path / "test.db"))
    monkeypatch.delenv("BRIEFREADY_API_KEY", raising=False)
    monkeypatch.setenv("ANTHROPIC_API_KEY", "your-key-here")

    monkeypatch.setattr(
        analyzer,
        "analyze_message",
        lambda project_name, category, message, feedback=None: {
            "overview": "Client wants an invoice portal.",
            "requirements": [
                {
                    "requirement": "View invoices",
                    "category": "functional",
                    "status": "confirmed",
                    "evidence": "view invoices",
                    "explanation": "Explicitly requested.",
                    "confidence": "high",
                },
                {
                    "requirement": "Hosting environment",
                    "category": "technical",
                    "status": "missing",
                    "evidence": None,
                    "explanation": "Not specified.",
                    "confidence": "high",
                },
            ],
            "clarification_questions": [
                {
                    "question": "Where will this portal be hosted?",
                    "priority": "medium",
                    "related_requirement": "Hosting environment",
                }
            ],
        },
    )

    health = main.health()
    assert health == {"status": "ok", "llm_configured": False}

    result = main.analyze(
        AnalyzeRequest(
            project_name="Invoice Portal",
            category="Web App",
            message=SAMPLE_MSG,
        )
    )
    assert result.id
    assert result.project_name == "Invoice Portal"
    analysis_id = result.id

    items = main.get_analyses()
    assert len(items) == 1
    assert items[0].id == analysis_id
    assert items[0].confirmed_count == 1
    assert items[0].open_count == 1

    detail = main.get_analysis_by_id(analysis_id)
    assert detail.message == SAMPLE_MSG

    deleted = main.remove_analysis(analysis_id)
    assert deleted == {"deleted": True, "id": analysis_id}

    with pytest.raises(HTTPException) as exc:
        main.get_analysis_by_id(analysis_id)
    assert exc.value.status_code == 404
    assert db.list_analyses() == []


def test_api_returns_503_when_llm_unavailable(tmp_path, monkeypatch):
    monkeypatch.setenv("BRIEFREADY_DB_PATH", str(tmp_path / "test.db"))
    monkeypatch.setenv("ANTHROPIC_API_KEY", "your-key-here")

    with pytest.raises(HTTPException) as exc:
        main.analyze(AnalyzeRequest(project_name="Test", message=SAMPLE_MSG))
    assert exc.value.status_code == 503


def test_optional_api_key_auth(monkeypatch):
    monkeypatch.delenv("BRIEFREADY_API_KEY", raising=False)
    assert auth.verify_api_token(None) is None

    monkeypatch.setenv("BRIEFREADY_API_KEY", "secret-token")
    assert auth.verify_api_token("secret-token") == "secret-token"

    with pytest.raises(HTTPException) as exc:
        auth.verify_api_token("wrong-token")
    assert exc.value.status_code == 401
