from datetime import UTC, datetime
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.mail import send_portal_notification
from app.models import FamilyCase, User
from app.portal_deps import audit, require_staff
from app.portal_schemas import StaffApproveDocumentsIn, StaffCaseSummary, StaffCremationIn, StaffLockDeliveryIn
from app.portal_service import ensure_cremation_row, ensure_delivery_row, load_case_for_client, recompute_current_stage

router = APIRouter(prefix="/portal/staff", tags=["portal-staff"])


@router.get("/cases", response_model=list[StaffCaseSummary])
def list_cases(
    db: Annotated[Session, Depends(get_db)],
    _: Annotated[User, Depends(require_staff)],
) -> list[StaffCaseSummary]:
    rows = db.scalars(select(FamilyCase)).all()
    result: list[StaffCaseSummary] = []
    for case in rows:
        client = db.get(User, case.client_user_id)
        result.append(
            StaffCaseSummary(
                case_id=case.id,
                client_email=client.email if client else "",
                deceased_name=case.deceased_name,
                current_stage_key=case.current_stage_key,
                documents_approved=case.documents_approved,
            )
        )
    return result


@router.post("/cases/{case_id}/documents-approval")
def approve_documents(
    case_id: UUID,
    body: StaffApproveDocumentsIn,
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(require_staff)],
) -> dict[str, str]:
    case = load_case_for_client(db, case_id)
    if case is None:
        raise HTTPException(status_code=404, detail="case_not_found")
    case.documents_approved = body.approved
    audit(db, case_id=case.id, actor_user_id=user.id, action="documents_approval")
    recompute_current_stage(case, db)
    db.commit()
    client = db.get(User, case.client_user_id)
    if client and body.approved:
        send_portal_notification(
            client.email,
            "Sus documentos fueron autorizados",
            "El equipo Eternova revisó y autorizó la documentación cargada en su portal de familia.",
        )
    return {"status": "ok"}


@router.post("/cases/{case_id}/cremation")
def set_cremation(
    case_id: UUID,
    body: StaffCremationIn,
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(require_staff)],
) -> dict[str, str]:
    case = load_case_for_client(db, case_id)
    if case is None:
        raise HTTPException(status_code=404, detail="case_not_found")
    sched = ensure_cremation_row(case, db)
    sched.scheduled_at = body.scheduled_at
    sched.published_to_client = body.publish
    audit(db, case_id=case.id, actor_user_id=user.id, action="cremation_scheduled")
    recompute_current_stage(case, db)
    db.commit()
    client = db.get(User, case.client_user_id)
    if client and body.publish:
        send_portal_notification(
            client.email,
            "Fecha de cremación confirmada",
            "Ingrese a su portal de familia para ver la fecha programada de su servicio.",
        )
    return {"status": "ok"}


@router.post("/cases/{case_id}/delivery-lock")
def lock_delivery(
    case_id: UUID,
    body: StaffLockDeliveryIn,
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(require_staff)],
) -> dict[str, str]:
    case = load_case_for_client(db, case_id)
    if case is None:
        raise HTTPException(status_code=404, detail="case_not_found")
    delivery = ensure_delivery_row(case, db)
    delivery.delivery_locked_at = datetime.now(UTC) if body.lock else None
    audit(db, case_id=case.id, actor_user_id=user.id, action="delivery_lock")
    recompute_current_stage(case, db)
    db.commit()
    return {"status": "ok"}