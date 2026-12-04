from datetime import UTC, datetime
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import FamilyCase
from app.portal_deps import audit, get_client_case, require_client
from app.portal_schemas import CaseOut
from app.portal_service import (
    build_case_out,
    ensure_urn_row,
    load_case_for_client,
    recompute_current_stage,
)

router = APIRouter(prefix="/portal", tags=["portal"])


@router.get("/case", response_model=CaseOut)
def get_case(
    case: Annotated[FamilyCase, Depends(get_client_case)],
    db: Annotated[Session, Depends(get_db)],
    user=Depends(require_client),
) -> CaseOut:
    loaded = load_case_for_client(db, case.id)
    assert loaded is not None
    recompute_current_stage(loaded, db)
    db.commit()
    db.refresh(loaded)
    return build_case_out(loaded)


@router.post("/urn/visited", response_model=CaseOut)
def mark_shop_visited(
    case: Annotated[FamilyCase, Depends(get_client_case)],
    db: Annotated[Session, Depends(get_db)],
    user=Depends(require_client),
) -> CaseOut:
    urn = ensure_urn_row(case, db)
    if urn.shop_visited_at is None:
        urn.shop_visited_at = datetime.now(UTC)
        audit(db, case_id=case.id, actor_user_id=user.id, action="urn_shop_visited")
    recompute_current_stage(case, db)
    db.commit()
    loaded = load_case_for_client(db, case.id)
    assert loaded is not None
    return build_case_out(loaded)