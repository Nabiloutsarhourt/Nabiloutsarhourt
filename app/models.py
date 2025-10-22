from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum
from typing import List, Optional


class MissionStatus(str, Enum):
    PENDING = "pending"
    AWAITING_ACCEPTANCE = "awaiting_acceptance"
    IN_PROGRESS = "in_progress"
    DECLARED = "declared"
    NEEDS_CORRECTION = "needs_correction"
    VALIDATED = "validated"
    FINANCIAL_REVIEW = "financial_review"
    COMPLETED = "completed"


@dataclass
class RateInfo:
    rate_type: str
    amount: float
    unit: str


@dataclass
class MissionDeclaration:
    declared_at: datetime
    start_time: Optional[datetime]
    end_time: Optional[datetime]
    hours_worked: Optional[float]
    pages_translated: Optional[int]
    notes: Optional[str]
    attachments: List[str] = field(default_factory=list)


@dataclass
class FinancialInfo:
    amount_ht: float
    amount_tva: float
    amount_ttc: float
    chorus_status: str
    comment: Optional[str] = None


@dataclass
class PaymentInfo:
    payment_mode: str
    payment_date: datetime
    reference: Optional[str] = None


@dataclass
class Mission:
    id: str
    mission_type: str
    language: str
    location: str
    scheduled_start: datetime
    details: Optional[str]
    created_by: str
    service_public_contact: dict
    status: MissionStatus = MissionStatus.PENDING
    interpreter_id: Optional[str] = None
    company_id: Optional[str] = None
    rate: Optional[RateInfo] = None
    interpreter_acceptance: Optional[bool] = None
    declaration: Optional[MissionDeclaration] = None
    financial_info: Optional[FinancialInfo] = None
    payment_info: Optional[PaymentInfo] = None
    admin_comments: List[str] = field(default_factory=list)
    activity_log: List[str] = field(default_factory=list)

    def log(self, message: str) -> None:
        timestamp = datetime.utcnow().isoformat()
        self.activity_log.append(f"{timestamp} - {message}")
