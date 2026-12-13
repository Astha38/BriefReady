from pydantic import ValidationError

from app.pipeline.brief import build_brief
from app.pipeline.llm import analyze_message
from app.pipeline.questions import process_questions
from app.pipeline.validator import detect_conflicts, normalize, verify_requirements
from app.schemas import AnalysisResult, AnalyzeRequest, Requirement

MAX_ATTEMPTS = 2


def _parse_requirements(raw_items: list, warnings: list[str]) -> list[Requirement]:
    parsed = []
    for item in raw_items:
        try:
            parsed.append(Requirement(**item))
        except (ValidationError, TypeError) as e:
            name = item.get("requirement", "?") if isinstance(item, dict) else "?"
            warnings.append(f"Dropped invalid item '{name}': {e.__class__.__name__}")
    return parsed


def run_analysis(req: AnalyzeRequest) -> AnalysisResult:
    warnings: list[str] = []
    feedback = None
    accepted: list[Requirement] = []
    raw: dict = {}

    for attempt in range(MAX_ATTEMPTS):
        raw = analyze_message(req.project_name, req.category, req.message, feedback)
        parsed = _parse_requirements(raw.get("requirements", []), warnings)
        accepted, rejected = verify_requirements(parsed, req.message)
        if not rejected:
            break
        bad = [r.evidence for r in rejected]
        feedback = (
            f"These quotes were NOT found verbatim in the client message: {bad}. "
            "Quote exactly or reclassify the item."
        )
        if attempt == MAX_ATTEMPTS - 1:
            warnings += [
                f"Removed '{r.requirement}': its quote was not found in the original message."
                for r in rejected
            ]

    # Detect contradictions/conflicts before deduplicating
    accepted, conflict_warnings = detect_conflicts(accepted)
    warnings.extend(conflict_warnings)

    # Remove remaining duplicates
    seen, unique = set(), []
    for r in accepted:
        key = normalize(r.requirement)
        if key not in seen:
            seen.add(key)
            unique.append(r)

    # Keep only questions tied to a real unclear/missing requirement
    questions = process_questions(raw.get("clarification_questions", []), unique, warnings)

    return AnalysisResult(
        project_name=req.project_name,
        requirements=unique,
        project_brief=build_brief(raw.get("overview", ""), unique),
        clarification_questions=questions,
        warnings=warnings,
    )
