from __future__ import annotations

from datetime import datetime
from typing import List, Optional
from uuid import uuid4

from fastapi import FastAPI, HTTPException, Query

from .models import (
    FinancialInfo,
    Mission,
    MissionDeclaration,
    MissionStatus,
    PaymentInfo,
    RateInfo,
)
from .schemas import (
    AdminValidationRequest,
    FinancialUpdateRequest,
    MissionAcceptanceRequest,
    MissionAssignRequest,
    MissionCreate,
    MissionDeclarationRequest,
    MissionResponse,
    MissionStatsResponse,
    PaymentRequest,
)
from .storage import repository


app = FastAPI(
    title="InterprèteConnect API",
    description=(
        "API de démonstration pour la gestion des missions d'interprétariat. "
        "Elle illustre le workflow complet décrit dans le concept InterprèteConnect."
    ),
)


def get_mission_or_404(mission_id: str) -> Mission:
    try:
        return repository.get(mission_id)
    except KeyError as exc:  # pragma: no cover - FastAPI converts to HTTPException
        raise HTTPException(status_code=404, detail="Mission introuvable") from exc


@app.post("/missions", response_model=MissionResponse, status_code=201)
def create_mission(payload: MissionCreate) -> MissionResponse:
    mission = Mission(
        id=str(uuid4()),
        mission_type=payload.mission_type,
        language=payload.language,
        location=payload.location,
        scheduled_start=payload.scheduled_start,
        details=payload.details,
        created_by=payload.created_by,
        service_public_contact=payload.service_public_contact.dict(),
    )
    mission.log("Mission créée par le service public")
    repository.add(mission)
    return MissionResponse.from_mission(mission)


@app.get("/missions", response_model=List[MissionResponse])
def list_missions(status: Optional[MissionStatus] = Query(None)) -> List[MissionResponse]:
    missions = repository.list()
    if status:
        missions = [mission for mission in missions if mission.status == status]
    return [MissionResponse.from_mission(mission) for mission in missions]


@app.get("/missions/stats", response_model=MissionStatsResponse)
def mission_stats() -> MissionStatsResponse:
    missions = list(repository.list())
    stats = {status.value: 0 for status in MissionStatus}
    for mission in missions:
        stats[mission.status.value] += 1
    return MissionStatsResponse(total=len(missions), by_status=stats)


@app.get("/missions/{mission_id}", response_model=MissionResponse)
def get_mission(mission_id: str) -> MissionResponse:
    mission = get_mission_or_404(mission_id)
    return MissionResponse.from_mission(mission)


@app.post("/missions/{mission_id}/assign", response_model=MissionResponse)
def assign_mission(mission_id: str, payload: MissionAssignRequest) -> MissionResponse:
    mission = get_mission_or_404(mission_id)
    if mission.status not in {MissionStatus.PENDING, MissionStatus.NEEDS_CORRECTION}:
        raise HTTPException(
            status_code=400,
            detail="Seules les missions en attente ou à corriger peuvent être affectées",
        )
    mission.interpreter_id = payload.interpreter_id
    mission.company_id = payload.company_id
    mission.rate = RateInfo(
        rate_type=payload.rate_type,
        amount=payload.amount,
        unit=payload.unit,
    )
    mission.status = MissionStatus.AWAITING_ACCEPTANCE
    mission.log(
        "Mission affectée par l'administrateur à l'interprète "
        f"{payload.interpreter_id} et à la société {payload.company_id}"
    )
    return MissionResponse.from_mission(mission)


@app.post("/missions/{mission_id}/interpreter-response", response_model=MissionResponse)
def interpreter_response(
    mission_id: str, payload: MissionAcceptanceRequest
) -> MissionResponse:
    mission = get_mission_or_404(mission_id)
    if mission.status != MissionStatus.AWAITING_ACCEPTANCE:
        raise HTTPException(status_code=400, detail="La mission n'attend pas de réponse")
    mission.interpreter_acceptance = payload.accept
    if payload.accept:
        mission.status = MissionStatus.IN_PROGRESS
        mission.log("L'interprète a accepté la mission")
    else:
        mission.status = MissionStatus.PENDING
        mission.interpreter_id = None
        mission.log("L'interprète a refusé la mission")
    if payload.comment:
        mission.admin_comments.append(payload.comment)
    return MissionResponse.from_mission(mission)


@app.post("/missions/{mission_id}/declare", response_model=MissionResponse)
def declare_completion(mission_id: str, payload: MissionDeclarationRequest) -> MissionResponse:
    mission = get_mission_or_404(mission_id)
    if mission.status not in {MissionStatus.IN_PROGRESS, MissionStatus.NEEDS_CORRECTION}:
        raise HTTPException(
            status_code=400,
            detail="La mission doit être en cours ou en correction pour être déclarée",
        )
    mission.declaration = MissionDeclaration(
        declared_at=datetime.utcnow(),
        start_time=payload.start_time,
        end_time=payload.end_time,
        hours_worked=payload.hours_worked,
        pages_translated=payload.pages_translated,
        notes=payload.notes,
        attachments=payload.attachments,
    )
    mission.status = MissionStatus.DECLARED
    mission.log("L'interprète a déclaré la fin de la mission")
    return MissionResponse.from_mission(mission)


@app.post("/missions/{mission_id}/admin-validation", response_model=MissionResponse)
def admin_validation(
    mission_id: str, payload: AdminValidationRequest
) -> MissionResponse:
    mission = get_mission_or_404(mission_id)
    if mission.status != MissionStatus.DECLARED:
        raise HTTPException(status_code=400, detail="La mission doit être déclarée")
    if payload.comment:
        mission.admin_comments.append(payload.comment)
    if payload.approved:
        mission.status = MissionStatus.VALIDATED
        mission.log("L'administrateur a validé la mission")
    else:
        mission.status = MissionStatus.NEEDS_CORRECTION
        mission.log("L'administrateur a demandé une correction")
    return MissionResponse.from_mission(mission)


@app.post("/missions/{mission_id}/financial-review", response_model=MissionResponse)
def financial_review(
    mission_id: str, payload: FinancialUpdateRequest
) -> MissionResponse:
    mission = get_mission_or_404(mission_id)
    if mission.status not in {MissionStatus.VALIDATED, MissionStatus.FINANCIAL_REVIEW}:
        raise HTTPException(
            status_code=400,
            detail="La mission doit être validée avant le contrôle financier",
        )
    amount_ht = 0.0 if payload.reset_amounts else payload.amount_ht
    amount_tva = 0.0 if payload.reset_amounts else payload.amount_tva
    amount_ttc = 0.0 if payload.reset_amounts else payload.amount_ttc
    mission.financial_info = FinancialInfo(
        amount_ht=amount_ht,
        amount_tva=amount_tva,
        amount_ttc=amount_ttc,
        chorus_status=payload.chorus_status,
        comment=payload.comment,
    )
    mission.status = MissionStatus.FINANCIAL_REVIEW
    mission.log("La société mandatée a mis à jour les informations financières")
    return MissionResponse.from_mission(mission)


@app.post("/missions/{mission_id}/payment", response_model=MissionResponse)
def record_payment(mission_id: str, payload: PaymentRequest) -> MissionResponse:
    mission = get_mission_or_404(mission_id)
    if mission.status != MissionStatus.FINANCIAL_REVIEW:
        raise HTTPException(
            status_code=400,
            detail="La mission doit avoir été contrôlée financièrement",
        )
    mission.payment_info = PaymentInfo(
        payment_mode=payload.payment_mode,
        payment_date=payload.payment_date,
        reference=payload.reference,
    )
    mission.status = MissionStatus.COMPLETED
    mission.log("Paiement de l'interprète enregistré par la société")
    return MissionResponse.from_mission(mission)


@app.on_event("startup")
def startup_banner() -> None:  # pragma: no cover - only for human observers
    app.logger.info("InterprèteConnect API démarrée")
