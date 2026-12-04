from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import AuthorizedPerson, FamilyCase, User
from app.portal_deps import audit, get_client_case, require_client
from app.portal_schemas import AuthorizedPersonIn, AuthorizedPersonOut, CaseOut
from app.portal_service import build_case_out, load_case_for_client

router = APIRouter(prefix="/portal/persons", tags=["portal-persons"])

MAX_PERSONS = 8


def _case_out(db: Session, case_id: UUID) -> CaseOut:
    loaded = load_case_for_client(db, case_id)
    assert loaded is not None
    return build_case_out(loaded)


@router.post("", response_model=AuthorizedPersonOut)
def create_person(
    body: AuthorizedPersonIn,
    case: Annotated[FamilyCase, Depends(get_client_case)],
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(require_client)],
) -> AuthorizedPersonOut:
    count = db.scalar(
        select(func.count()).select_from(AuthorizedPerson).where(AuthorizedPerson.case_id == case.id)
    )
    if (count or 0) >= MAX_PERSONS:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="max_persons")
    order = count or 0
    person = AuthorizedPerson(
        case_id=case.id,
        name=body.name.strip(),
        relationship_label=body.relationship_label.strip(),
        phone=body.phone.strip(),
        sort_order=order,
    )
    db.add(person)
    audit(db, case_id=case.id, actor_user_id=user.id, action="person_added")
    db.commit()
    db.refresh(person)
    return AuthorizedPersonOut(
        id=person.id,
        name=person.name,
        relationship_label=person.relationship_label,
        phone=person.phone,
        sort_order=person.sort_order,
    )


@router.patch("/{person_id}", response_model=AuthorizedPersonOut)
def update_person(
    person_id: UUID,
    body: AuthorizedPersonIn,
    case: Annotated[FamilyCase, Depends(get_client_case)],
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(require_client)],
) -> AuthorizedPersonOut:
    person = db.get(AuthorizedPerson, person_id)
    if person is None or person.case_id != case.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="not_found")
    person.name = body.name.strip()
    person.relationship_label = body.relationship_label.strip()
    person.phone = body.phone.strip()
    audit(db, case_id=case.id, actor_user_id=user.id, action="person_updated")
    db.commit()
    db.refresh(person)
    return AuthorizedPersonOut(
        id=person.id,
        name=person.name,
        relationship_label=person.relationship_label,
        phone=person.phone,
        sort_order=person.sort_order,
    )


@router.delete("/{person_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_person(
    person_id: UUID,
    case: Annotated[FamilyCase, Depends(get_client_case)],
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(require_client)],
) -> None:
    person = db.get(AuthorizedPerson, person_id)
    if person is None or person.case_id != case.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="not_found")
    count = db.scalar(
        select(func.count()).select_from(AuthorizedPerson).where(AuthorizedPerson.case_id == case.id)
    )
    if (count or 0) <= 1:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="min_persons")
    db.delete(person)
    audit(db, case_id=case.id, actor_user_id=user.id, action="person_removed")
    db.commit()