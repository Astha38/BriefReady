import pytest
from pydantic import ValidationError

from app.pipeline.validator import evidence_in_message, verify_requirements
from app.schemas import Requirement

MSG = "I need an e-commerce website. Customers should be able to browse products and purchase them online."


def test_exact_quote_found():
    assert evidence_in_message("browse products and purchase them online", MSG)


def test_case_and_spacing_ignored():
    assert evidence_in_message("CUSTOMERS  should be able to browse", MSG)


def test_invented_quote_rejected():
    assert not evidence_in_message("customers can pay with UPI", MSG)


def test_confirmed_needs_evidence():
    with pytest.raises(ValidationError):
        Requirement(requirement="x", status="confirmed", explanation="e")


def test_missing_must_not_have_evidence():
    with pytest.raises(ValidationError):
        Requirement(requirement="x", status="missing", evidence="q" * 10, explanation="e")


def test_verify_splits_good_and_bad():
    good = Requirement(requirement="a", status="confirmed", evidence="browse products", explanation="e")
    bad = Requirement(requirement="b", status="confirmed", evidence="wishlist feature", explanation="e")
    accepted, rejected = verify_requirements([good, bad], MSG)
    assert [r.requirement for r in accepted] == ["a"] and accepted[0].evidence_verified
    assert [r.requirement for r in rejected] == ["b"]
