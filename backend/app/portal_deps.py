import uuid
from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import FamilyCase, User
from app.security import decode_access_token

bearer = HTTPBearer(auto_error=False)


def get_current_user(
    creds: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
    db: Annotated[Session, Depends(get_db)],
) -> User:
    if creds is None or creds.scheme.lower() != "bearer":
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, detail="auth_required")
    try:
        payload = decode_access_token(creds.credentials)
        user_id = uuid.UUID(payload["sub"])
    except Exception as exc:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, detail="invalid_token") from exc

    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, detail="invalid_token")
    return user


def require_client(user: Annotated[User, Depends(get_current_user)]) -> User:
    if user.role != "client":
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="clients_only")
    return user


def require_staff(user: Annotated[User, Depends(get_current_user)]) -> User:
    if user.role not in {"staff", "admin"}:
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="staff_only")
    return user


def get_client_case(
    user: Annotated[User, Depends(require_client)],
    db: Annotated[Session, Depends(get_db)],
) -> FamilyCase:
    case = db.scalar(select(FamilyCase).where(FamilyCase.client_user_id == user.id))
    if case is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="case_not_found")
    return case


def audit(
    db: Session,
    *,
    case_id: uuid.UUID | None,
    actor_user_id: uuid.UUID | None,
    action: str,
    metadata: str | None = None,
) -> None:
    from app.models import AuditLog

    db.add(
        AuditLog(
            case_id=case_id,
            actor_user_id=actor_user_id,
            action=action,
            metadata_json=metadata,
        )
    )