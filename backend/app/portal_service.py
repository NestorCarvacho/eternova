from datetime import UTC, date, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.config import settings
from app.models import (
    AnforaDelivery,
    AuthorizedPerson,
    CaseDocument,
    CaseTimelineStage,
    CremationSchedule,
    FamilyCase,
    UrnSelection,
)
from app.portal_constants import ALL_DOCUMENT_KINDS, STAGE_KEYS
from app.portal_schemas import (
    CaseOut,
    CremationOut,
    DeliveryOut,
    DocumentSlotOut,
    TimelineStageOut,
    UrnOut,
    AuthorizedPersonOut,
)


def _latest_docs_by_kind(documents: list[CaseDocument]) -> dict[str, CaseDocument]:
    result: dict[str, CaseDocument] = {}
    for doc in sorted(documents, key=lambda d: d.created_at):
        result[doc.kind] = doc
    return result


def recompute_current_stage(case: FamilyCase, db: Session) -> None:
    docs = _latest_docs_by_kind(case.documents)
    client_docs_ok = all(k in docs for k in ("death_cert", "applicant_id", "deceased_id"))
    stages = {s.stage_key: s for s in case.timeline_stages}

    def complete(key: str, when: datetime | None = None, display: date | None = None) -> None:
        stage = stages.get(key)
        if stage and stage.completed_at is None:
            stage.completed_at = when or datetime.now(UTC)
            if display is not None:
                stage.display_date = display

    if docs.get("contract_signed") and docs["contract_signed"].available_to_client:
        complete("contract_signature", docs["contract_signed"].created_at)
    if client_docs_ok:
        complete("document_upload")
    if case.documents_approved:
        complete("document_authorization")
    if docs.get("burial_permit") and docs["burial_permit"].available_to_client:
        complete("civil_registry", docs["burial_permit"].created_at)
    sched = case.cremation_schedule
    if sched and sched.published_to_client and sched.scheduled_at:
        complete(
            "cremation_date",
            sched.scheduled_at,
            sched.scheduled_at.date(),
        )
    urn = case.urn_selection
    if urn and urn.shop_visited_at:
        complete("urn_selection", urn.shop_visited_at)
    delivery = case.anfora_delivery
    if delivery and delivery.delivery_locked_at:
        complete("anfora_delivery", delivery.delivery_locked_at)

    current = STAGE_KEYS[0]
    for key in STAGE_KEYS:
        stage = stages.get(key)
        if stage and stage.completed_at is None:
            current = key
            break
        current = key
    case.current_stage_key = current
    db.add(case)


def build_case_out(case: FamilyCase) -> CaseOut:
    docs = _latest_docs_by_kind(case.documents)
    timeline: list[TimelineStageOut] = []
    for key in STAGE_KEYS:
        stage = next((s for s in case.timeline_stages if s.stage_key == key), None)
        completed = bool(stage and stage.completed_at)
        timeline.append(
            TimelineStageOut(
                stage_key=key,
                completed=completed,
                display_date=stage.display_date if stage else None,
                is_current=case.current_stage_key == key,
            )
        )

    document_slots: list[DocumentSlotOut] = []
    for kind in sorted(ALL_DOCUMENT_KINDS):
        doc = docs.get(kind)
        document_slots.append(
            DocumentSlotOut(
                kind=kind,
                uploaded=doc is not None,
                available_to_client=bool(doc and doc.available_to_client),
                filename=doc.original_filename if doc else None,
                updated_at=doc.created_at if doc else None,
            )
        )

    persons = sorted(case.authorized_persons, key=lambda p: p.sort_order)
    sched = case.cremation_schedule
    cremation_cert = docs.get("cremation_cert")
    urn = case.urn_selection
    delivery = case.anfora_delivery

    return CaseOut(
        case_id=case.id,
        plan_slug=case.plan_slug,
        deceased_name=case.deceased_name,
        current_stage_key=case.current_stage_key,
        documents_approved=case.documents_approved,
        timeline=timeline,
        documents=document_slots,
        authorized_persons=[
            AuthorizedPersonOut(
                id=p.id,
                name=p.name,
                relationship_label=p.relationship_label,
                phone=p.phone,
                sort_order=p.sort_order,
            )
            for p in persons
        ],
        cremation=CremationOut(
            scheduled_at=sched.scheduled_at if sched else None,
            published=bool(sched and sched.published_to_client),
            cert_available=bool(
                cremation_cert and cremation_cert.available_to_client
            ),
        ),
        urn=UrnOut(
            shop_url=case.virtual_shop_url or settings.virtual_shop_url,
            shop_visited=bool(urn and urn.shop_visited_at),
        ),
        delivery=DeliveryOut(
            mode=delivery.mode if delivery else None,
            address=delivery.address if delivery else None,
            scheduled_at=delivery.scheduled_at if delivery else None,
            locked=bool(delivery and delivery.delivery_locked_at),
        ),
    )


def load_case_for_client(db: Session, case_id) -> FamilyCase | None:
    return db.scalar(
        select(FamilyCase)
        .where(FamilyCase.id == case_id)
        .options(
            selectinload(FamilyCase.timeline_stages),
            selectinload(FamilyCase.documents),
            selectinload(FamilyCase.authorized_persons),
            selectinload(FamilyCase.cremation_schedule),
            selectinload(FamilyCase.urn_selection),
            selectinload(FamilyCase.anfora_delivery),
        )
    )


def ensure_delivery_row(case: FamilyCase, db: Session) -> AnforaDelivery:
    if case.anfora_delivery:
        return case.anfora_delivery
    row = AnforaDelivery(case_id=case.id)
    db.add(row)
    db.flush()
    case.anfora_delivery = row
    return row


def ensure_urn_row(case: FamilyCase, db: Session) -> UrnSelection:
    if case.urn_selection:
        return case.urn_selection
    row = UrnSelection(case_id=case.id)
    db.add(row)
    db.flush()
    case.urn_selection = row
    return row


def ensure_cremation_row(case: FamilyCase, db: Session) -> CremationSchedule:
    if case.cremation_schedule:
        return case.cremation_schedule
    row = CremationSchedule(case_id=case.id)
    db.add(row)
    db.flush()
    case.cremation_schedule = row
    return row