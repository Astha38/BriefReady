from app.schemas import Brief, Category, Requirement, Status


def _dedupe(items: list[str]) -> list[str]:
    seen: set[str] = set()
    result: list[str] = []
    for item in items:
        key = item.strip().lower()
        if key and key not in seen:
            seen.add(key)
            result.append(item.strip())
    return result


def build_brief(overview: str, requirements: list[Requirement]) -> Brief:
    """Organize verified requirements into a structured project brief."""
    objectives: list[str] = []
    functional_requirements: list[str] = []
    deliverables: list[str] = []
    technical_constraints: list[str] = []
    deadline_and_budget: list[str] = []
    unresolved_requirements: list[str] = []
    to_be_confirmed: list[str] = []

    for req in requirements:
        if req.status == Status.unclear:
            unresolved_requirements.append(f"{req.requirement} — {req.explanation}")
            continue
        if req.status == Status.missing:
            to_be_confirmed.append(f"{req.requirement} — {req.explanation}")
            continue

        if req.category == Category.objective:
            objectives.append(req.requirement)
        elif req.category in (Category.functional, Category.user_role, Category.other):
            functional_requirements.append(req.requirement)
        elif req.category == Category.deliverable:
            deliverables.append(req.requirement)
        elif req.category in (Category.technical, Category.design, Category.integration):
            technical_constraints.append(req.requirement)
        elif req.category in (Category.timeline, Category.budget):
            deadline_and_budget.append(req.requirement)

    clean_overview = (overview or "").strip()

    return Brief(
        project_overview=clean_overview,
        objectives=_dedupe(objectives),
        functional_requirements=_dedupe(functional_requirements),
        deliverables=_dedupe(deliverables),
        technical_constraints=_dedupe(technical_constraints),
        deadline_and_budget=_dedupe(deadline_and_budget),
        unresolved_requirements=_dedupe(unresolved_requirements),
        to_be_confirmed=_dedupe(to_be_confirmed),
    )
