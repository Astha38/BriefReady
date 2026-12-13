from pydantic import ValidationError

from app.pipeline.validator import normalize
from app.schemas import Priority, Question, Requirement, Status

_PRIORITY_RANK = {
    Priority.high: 0,
    Priority.medium: 1,
    Priority.low: 2,
}


def process_questions(
    raw_questions: list,
    requirements: list[Requirement],
    warnings: list[str],
) -> list[Question]:
    """Validate, filter, deduplicate, and prioritize clarification questions.

    Only questions linked to an unclear or missing requirement are kept.
    """
    open_reqs = [r for r in requirements if r.status != Status.confirmed]
    open_names = {normalize(r.requirement) for r in open_reqs}

    questions: list[Question] = []
    seen_questions: set[str] = set()
    covered_reqs: set[str] = set()

    for raw in raw_questions:
        try:
            question = Question(**raw)
        except (ValidationError, TypeError):
            continue

        rel_key = normalize(question.related_requirement)
        if rel_key not in open_names:
            warnings.append("Dropped a question not linked to an open requirement.")
            continue

        q_key = normalize(question.question)
        if q_key in seen_questions:
            continue
        seen_questions.add(q_key)
        covered_reqs.add(rel_key)
        questions.append(question)

    # Ensure requirements flagged as conflicts by post-processing always have a question
    for req in open_reqs:
        req_key = normalize(req.requirement)
        if req_key not in covered_reqs and "conflict detected:" in req.explanation.lower():
            questions.append(
                Question(
                    question=f"Please clarify the conflicting details regarding '{req.requirement}'.",
                    priority=Priority.high,
                    related_requirement=req.requirement,
                )
            )
            covered_reqs.add(req_key)

    questions.sort(key=lambda q: _PRIORITY_RANK.get(q.priority, 99))
    return questions
