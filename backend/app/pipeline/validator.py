import re

from app.pipeline.evidence import evidence_in_message, normalize_text
from app.schemas import Category, Requirement, Status

_EXCLUSIVE_CATEGORIES = {Category.timeline, Category.budget}
_NEGATION_PREFIXES = ("no ", "not ", "without ", "never ", "don't ", "do not ")


def normalize(text: str) -> str:
    """Normalize a requirement or question identifier for comparison."""
    return normalize_text(text)


def _strip_negation(text: str) -> tuple[bool, str]:
    norm = normalize(text)
    for prefix in _NEGATION_PREFIXES:
        if norm.startswith(prefix):
            return True, norm[len(prefix) :].strip()
    cleaned = re.sub(r"\b(no|not|without|never)\b", "", norm)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return (cleaned != norm), cleaned


def _combine_quotes(first: str | None, second: str | None) -> str | None:
    quotes = [q.strip() for q in (first, second) if q and q.strip()]
    if not quotes:
        return None
    if len(quotes) == 1 or normalize(quotes[0]) == normalize(quotes[1]):
        return quotes[0]
    return f"{quotes[0]} ... {quotes[1]}"


def _flag_as_conflict(req: Requirement, reason: str, other_evidence: str | None = None) -> Requirement:
    combined_evidence = _combine_quotes(req.evidence, other_evidence)
    explanation = req.explanation
    if reason.lower() not in explanation.lower():
        explanation = f"{explanation} Conflict detected: {reason}"
    return req.model_copy(
        update={
            "status": Status.unclear,
            "evidence": combined_evidence,
            "explanation": explanation,
        }
    )


def verify_requirements(
    requirements: list[Requirement],
    message: str,
) -> tuple[list[Requirement], list[Requirement]]:
    """Split requirements into verified-accepted and unverified-rejected lists."""
    accepted: list[Requirement] = []
    rejected: list[Requirement] = []

    for req in requirements:
        if req.status == Status.missing:
            accepted.append(req.model_copy(update={"evidence_verified": False}))
            continue

        if req.evidence and evidence_in_message(req.evidence, message):
            accepted.append(req.model_copy(update={"evidence_verified": True}))
        else:
            rejected.append(req.model_copy(update={"evidence_verified": False}))

    return accepted, rejected


def detect_conflicts(
    requirements: list[Requirement],
) -> tuple[list[Requirement], list[str]]:
    """Detect and flag contradictory requirements before deduplication.

    - Same normalized requirement appearing multiple times with differing evidence or status
      is merged into a single 'unclear' conflict requirement.
    - Multiple distinct 'confirmed' requirements in exclusive categories (timeline, budget)
      are flagged as 'unclear' so they require client confirmation.
    - Direct negation pairs in the same category (e.g. 'login' vs 'no login') are flagged
      as 'unclear'.
    """
    warnings: list[str] = []
    updated = list(requirements)

    # 1. Merge exact-name duplicates that have different evidence or statuses
    by_name: dict[str, list[int]] = {}
    for idx, req in enumerate(updated):
        by_name.setdefault(normalize(req.requirement), []).append(idx)

    to_drop: set[int] = set()
    for name_key, indices in by_name.items():
        if len(indices) < 2 or not name_key:
            continue
        first_idx = indices[0]
        base = updated[first_idx]
        for other_idx in indices[1:]:
            other = updated[other_idx]
            diff_evidence = (
                base.evidence
                and other.evidence
                and normalize(base.evidence) != normalize(other.evidence)
            )
            diff_status = base.status != other.status
            if diff_evidence or diff_status:
                base = _flag_as_conflict(
                    base,
                    f"conflicting statements found for '{base.requirement}'.",
                    other.evidence,
                )
                warnings.append(
                    f"Flagged conflicting statements for '{base.requirement}' as 'unclear'."
                )
            to_drop.add(other_idx)
        updated[first_idx] = base

    updated = [req for idx, req in enumerate(updated) if idx not in to_drop]

    # 2. Check exclusive categories (timeline, budget) for multiple confirmed items
    for category in _EXCLUSIVE_CATEGORIES:
        confirmed_indices = [
            i
            for i, req in enumerate(updated)
            if req.category == category and req.status == Status.confirmed
        ]
        if len(confirmed_indices) > 1:
            names = [updated[i].requirement for i in confirmed_indices]
            for idx in confirmed_indices:
                other_ev = next(
                    (updated[j].evidence for j in confirmed_indices if j != idx),
                    None,
                )
                updated[idx] = _flag_as_conflict(
                    updated[idx],
                    f"multiple {category.value} statements ({', '.join(names)}).",
                    other_ev,
                )
            warnings.append(
                f"Flagged conflicting {category.value} requirements as 'unclear'."
            )

    # 3. Check affirmative vs negated pairs in the same category
    for i in range(len(updated)):
        neg_i, stem_i = _strip_negation(updated[i].requirement)
        if not stem_i:
            continue
        for j in range(i + 1, len(updated)):
            if updated[i].category != updated[j].category:
                continue
            neg_j, stem_j = _strip_negation(updated[j].requirement)
            if neg_i != neg_j and stem_i == stem_j:
                ev_i = updated[i].evidence
                ev_j = updated[j].evidence
                updated[i] = _flag_as_conflict(
                    updated[i],
                    f"contradicts '{updated[j].requirement}'.",
                    ev_j,
                )
                updated[j] = _flag_as_conflict(
                    updated[j],
                    f"contradicts '{updated[i].requirement}'.",
                    ev_i,
                )
                warnings.append(
                    f"Flagged contradiction between '{updated[i].requirement}' "
                    f"and '{updated[j].requirement}' as 'unclear'."
                )

    return updated, warnings
