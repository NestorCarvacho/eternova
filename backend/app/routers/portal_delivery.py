from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import FamilyCase, User
from app.portal_deps import audit, get_client_case, require_client
from app.portal_schemas import CaseOut, DeliveryUpdateIn
from app.portal_service import (
    build_case_out,
    ensure_delivery_row,
    load_case_for_client,
    recompute_current_stage,
)

router = APIRouter(prefix="/portal/delivery", tags=["portal-delivery"])


@router.patch("", response_model=CaseOut)
def update_delivery(
    body: DeliveryUpdateIn,
    case: Annotated[FamilyCase, Depends(get_client_case)],
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(require_client)],
) -> CaseOut:
    delivery = ensure_delivery_row(case, db)
    if delivery.delivery_locked_at is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, detail="delivery_locked")
    delivery.mode = body.mode
    delivery.address = body.address if body.mode == "delivery" else None
    delivery.scheduled_at = body.scheduled_at
    audit(db, case_id=case.id, actor_user_id=user.id, action="delivery_updated")
    recompute_current_stage(case, db)
    db.commit()
    loaded = load_case_for_client(db, case.id)
    assert loaded is not None
    return build_case_out(loaded)