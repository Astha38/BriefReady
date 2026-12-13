from app.pipeline.evidence import evidence_in_message
from app.pipeline.validator import detect_conflicts
from app.schemas import Category, Requirement, Status


def test_ellipsis_multi_part_conflict_quote_verified():
    msg = (
        "We need the MVP live in 2 weeks for our demo. "
        "Also our internal team expects a 3-month launch window."
    )
    quote = "MVP live in 2 weeks ... 3-month launch window"
    assert evidence_in_message(quote, msg)


def test_ellipsis_quote_rejects_fabricated_part():
    msg = "We need the MVP live in 2 weeks."
    quote = "MVP live in 2 weeks ... 3-month launch window"
    assert not evidence_in_message(quote, msg)


def test_multiple_confirmed_timelines_flagged_as_unclear():
    reqs = [
        Requirement(
            requirement="Two-week launch",
            category=Category.timeline,
            status=Status.confirmed,
            evidence="launch in 2 weeks",
            explanation="Client mentioned a 2-week target.",
            evidence_verified=True,
        ),
        Requirement(
            requirement="Q4 launch",
            category=Category.timeline,
            status=Status.confirmed,
            evidence="target launch is Q4",
            explanation="Client also mentioned Q4.",
            evidence_verified=True,
        ),
    ]
    updated, warnings = detect_conflicts(reqs)
    assert all(r.status == Status.unclear for r in updated)
    assert any("timeline" in w.lower() for w in warnings)


def test_multiple_confirmed_budgets_flagged_as_unclear():
    reqs = [
        Requirement(
            requirement="Budget $5k",
            category=Category.budget,
            status=Status.confirmed,
            evidence="budget is $5,000",
            explanation="Initial budget.",
            evidence_verified=True,
        ),
        Requirement(
            requirement="Budget $12k",
            category=Category.budget,
            status=Status.confirmed,
            evidence="can stretch to $12,000",
            explanation="Upper budget.",
            evidence_verified=True,
        ),
    ]
    updated, warnings = detect_conflicts(reqs)
    assert all(r.status == Status.unclear for r in updated)
    assert any("budget" in w.lower() for w in warnings)


def test_negation_pair_contradiction_flagged():
    reqs = [
        Requirement(
            requirement="User authentication",
            category=Category.functional,
            status=Status.confirmed,
            evidence="users log in with email",
            explanation="Account login.",
            evidence_verified=True,
        ),
        Requirement(
            requirement="No user authentication",
            category=Category.functional,
            status=Status.confirmed,
            evidence="no login required",
            explanation="Public access.",
            evidence_verified=True,
        ),
    ]
    updated, warnings = detect_conflicts(reqs)
    assert all(r.status == Status.unclear for r in updated)
    assert len(warnings) == 1


def test_duplicate_name_with_differing_evidence_merged_as_unclear():
    reqs = [
        Requirement(
            requirement="Launch timeline",
            category=Category.timeline,
            status=Status.confirmed,
            evidence="launch next Friday",
            explanation="First date mentioned.",
            evidence_verified=True,
        ),
        Requirement(
            requirement="launch timeline",
            category=Category.timeline,
            status=Status.confirmed,
            evidence="launch in October",
            explanation="Second date mentioned.",
            evidence_verified=True,
        ),
    ]
    updated, warnings = detect_conflicts(reqs)
    assert len(updated) == 1
    assert updated[0].status == Status.unclear
    assert "launch next Friday" in (updated[0].evidence or "")
    assert "launch in October" in (updated[0].evidence or "")
    assert warnings
