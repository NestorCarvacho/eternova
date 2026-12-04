import logging
from datetime import UTC, date, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.models import (
    AnforaDelivery,
    AuthorizedPerson,
    CaseTimelineStage,
    CremationSchedule,
    FamilyCase,
    UrnSelection,
    User,
)
from app.portal_constants import STAGE_KEYS
from app.security import hash_password

logger = logging.getLogger("eternova")


def seed_portal_data(db: Session) -> None:
    if not settings.portal_seed_enabled:
        return

    staff = db.scalar(select(User).where(User.email == settings.portal_seed_staff_email))
    if staff is None:
        staff = User(
            email=settings.portal_seed_staff_email,
            password_hash=hash_password(settings.portal_seed_staff_password),
            role="staff",
        )
        db.add(staff)

    client = db.scalar(select(User).where(User.email == settings.portal_seed_client_email))
    if client is None:
        client = User(
            email=settings.portal_seed_client_email,
            password_hash=hash_password(settings.portal_seed_client_password),
            role="client",
        )
        db.add(client)
        db.flush()

    existing = db.scalar(select(FamilyCase).where(FamilyCase.client_user_id == client.id))
    if existing is not None:
        db.commit()
        return

    case = FamilyCase(
        client_user_id=client.id,
        plan_slug="cremacion-signature",
        deceased_name="Ejemplo de caso demo",
        current_stage_key=STAGE_KEYS[0],
        documents_approved=False,
        virtual_shop_url=settings.virtual_shop_url,
    )
    db.add(case)
    db.flush()

    today = date.today()
    for index, key in enumerate(STAGE_KEYS):
        completed_at = None
        display = None
        if index == 0:
            completed_at = datetime.now(UTC) - timedelta(days=5)
            display = today - timedelta(days=5)
        db.add(
            CaseTimelineStage(
                case_id=case.id,
                stage_key=key,
                completed_at=completed_at,
                display_date=display,
            )
        )

    db.add(
        AuthorizedPerson(
            case_id=case.id,
            name="María Pérez",
            relationship_label="Hija",
            phone="+56912345678",
            sort_order=0,
        )
    )
    db.add(CremationSchedule(case_id=case.id, scheduled_at=None, published_to_client=False))
    db.add(UrnSelection(case_id=case.id))
    db.add(AnforaDelivery(case_id=case.id))
    db.commit()
    logger.info("portal seed created demo client case")