from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field

from .models import Mission, MissionStatus


class ContactSchema(BaseModel):
    name: str
    email: str
    phone: Optional[str]


class MissionCreate(BaseModel):
    mission_type: str = Field(..., description="Type de prestation (traduction, interprétariat, etc.)")
    language: str
    location: str
    scheduled_start: datetime
    details: Optional[str]
    created_by: str = Field(..., description="Identifiant du service public à l'origine de la mission")
    service_public_contact: ContactSchema


class MissionAssignRequest(BaseModel):
    interpreter_id: str
    company_id: str
    rate_type: str
    amount: float
    unit: str = Field(..., description="Unité de calcul: heure, page ou mission")


class MissionAcceptanceRequest(BaseModel):
    accept: bool
    comment: Optional[str]


class MissionDeclarationRequest(BaseModel):
    start_time: Optional[datetime]
    end_time: Optional[datetime]
    hours_worked: Optional[float]
    pages_translated: Optional[int]
    notes: Optional[str]
    attachments: List[str] = Field(default_factory=list)


class AdminValidationRequest(BaseModel):
    approved: bool
    comment: Optional[str]


class FinancialUpdateRequest(BaseModel):
    amount_ht: float
    amount_tva: float
    amount_ttc: float
    chorus_status: str
    comment: Optional[str]
    reset_amounts: bool = False


class PaymentRequest(BaseModel):
    payment_mode: str
    payment_date: datetime
    reference: Optional[str]


class MissionResponse(BaseModel):
    id: str
    mission_type: str
    language: str
    location: str
    scheduled_start: datetime
    details: Optional[str]
    created_by: str
    service_public_contact: ContactSchema
    status: MissionStatus
    interpreter_id: Optional[str]
    company_id: Optional[str]
    rate: Optional[dict]
    interpreter_acceptance: Optional[bool]
    declaration: Optional[dict]
    financial_info: Optional[dict]
    payment_info: Optional[dict]
    admin_comments: List[str]
    activity_log: List[str]

    @classmethod
    def from_mission(cls, mission: Mission) -> "MissionResponse":
        rate = None
        if mission.rate:
            rate = {
                "rate_type": mission.rate.rate_type,
                "amount": mission.rate.amount,
                "unit": mission.rate.unit,
            }
        declaration = None
        if mission.declaration:
            declaration = {
                "declared_at": mission.declaration.declared_at,
                "start_time": mission.declaration.start_time,
                "end_time": mission.declaration.end_time,
                "hours_worked": mission.declaration.hours_worked,
                "pages_translated": mission.declaration.pages_translated,
                "notes": mission.declaration.notes,
                "attachments": mission.declaration.attachments,
            }
        financial = None
        if mission.financial_info:
            financial = {
                "amount_ht": mission.financial_info.amount_ht,
                "amount_tva": mission.financial_info.amount_tva,
                "amount_ttc": mission.financial_info.amount_ttc,
                "chorus_status": mission.financial_info.chorus_status,
                "comment": mission.financial_info.comment,
            }
        payment = None
        if mission.payment_info:
            payment = {
                "payment_mode": mission.payment_info.payment_mode,
                "payment_date": mission.payment_info.payment_date,
                "reference": mission.payment_info.reference,
            }
        return cls(
            id=mission.id,
            mission_type=mission.mission_type,
            language=mission.language,
            location=mission.location,
            scheduled_start=mission.scheduled_start,
            details=mission.details,
            created_by=mission.created_by,
            service_public_contact=mission.service_public_contact,
            status=mission.status,
            interpreter_id=mission.interpreter_id,
            company_id=mission.company_id,
            rate=rate,
            interpreter_acceptance=mission.interpreter_acceptance,
            declaration=declaration,
            financial_info=financial,
            payment_info=payment,
            admin_comments=mission.admin_comments,
            activity_log=mission.activity_log,
        )


class MissionStatsResponse(BaseModel):
    total: int
    by_status: dict
