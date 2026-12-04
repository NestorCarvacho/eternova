from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import User
from app.portal_schemas import LoginIn, LoginOut
from app.rate_limit import check_rate_limit
from app.security import create_access_token, verify_password

router = APIRouter(prefix="/portal/auth", tags=["portal-auth"])


@router.post("/login", response_model=LoginOut)
def login(
    body: LoginIn,
    db: Annotated[Session, Depends(get_db)],
) -> LoginOut:
    check_rate_limit("portal-login", limit=20, window_seconds=60)
    email = body.email.strip().lower()
    user = db.scalar(select(User).where(User.email == email))
    if user is None or not verify_password(body.password, user.password_hash):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, detail="invalid_credentials")
    return LoginOut(
        access_token=create_access_token(str(user.id), user.role),
        role=user.role,
        email=user.email,
    )