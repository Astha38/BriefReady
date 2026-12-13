from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field, model_validator


class Status(str, Enum):
    confirmed = "confirmed"
    unclear = "unclear"
    missing = "missing"


class Category(str, Enum):
    objective = "objective"
    functional = "functional"
    deliverable = "deliverable"
    timeline = "timeline"
    budget = "budget"
    technical = "technical"
    user_role = "user_role"
    design = "design"
    integration = "integration"
    other = "other"


class Priority(str, Enum):
    high = "high"
    medium = "medium"
    low = "low"


class Confidence(str, Enum):
    high = "high"
    medium = "medium"
    low = "low"


class AnalyzeRequest(BaseModel):
    project_name: str = Field(min_length=1, max_length=200)
    message: str = Field(min_length=20, max_length=20000)
    category: Optional[str] = None


class Requirement(BaseModel):
    requirement: str = Field(min_length=1)
    category: Category = Category.other
    status: Status
    evidence: Optional[str] = None
    explanation: str = Field(min_length=1)
    confidence: Optional[Confidence] = None
    # Set by our own code (never by the AI): True only if the quote was found
    # in the original client message.
    evidence_verified: bool = False

    @model_validator(mode="after")
    def evidence_rules(self):
        has_evidence = bool(self.evidence and self.evidence.strip())
        if self.status in (Status.confirmed, Status.unclear) and not has_evidence:
            raise ValueError(f"'{self.status.value}' requirements must have evidence")
        if self.status == Status.missing and has_evidence:
            raise ValueError("'missing' requirements must not have evidence")
        return self


class Question(BaseModel):
    question: str = Field(min_length=1)
    priority: Priority
    related_requirement: str


class Brief(BaseModel):
    project_overview: str = ""
    objectives: list[str] = []
    functional_requirements: list[str] = []
    deliverables: list[str] = []
    technical_constraints: list[str] = []
    deadline_and_budget: list[str] = []
    unresolved_requirements: list[str] = []
    to_be_confirmed: list[str] = []


class AnalysisResult(BaseModel):
    id: Optional[str] = None
    created_at: Optional[str] = None
    project_name: str
    requirements: list[Requirement]
    project_brief: Brief
    clarification_questions: list[Question]
    warnings: list[str] = []


class SavedAnalysisSummary(BaseModel):
    id: str
    project_name: str
    category: Optional[str] = None
    created_at: str
    requirement_count: int
    confirmed_count: int
    open_count: int
    question_count: int


class SavedAnalysisRecord(BaseModel):
    id: str
    project_name: str
    category: Optional[str] = None
    message: str
    created_at: str
    result: AnalysisResult
