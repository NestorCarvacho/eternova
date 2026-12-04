from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import CaseDocument, FamilyCase, User
from app.portal_constants import (
    ALLOWED_UPLOAD_MIME,
    ALL_DOCUMENT_KINDS,
    CLIENT_UPLOAD_KINDS,
    MAX_UPLOAD_BYTES,
    STAFF_DOWNLOAD_KINDS,
)
from app.portal_deps import audit, get_client_case, require_client, require_staff
from app.portal_service import load_case_for_client, recompute_current_stage
from app.storage import open_case_file, save_case_file

router = APIRouter(prefix="/portal/documents", tags=["portal-documents"])


async def _read_upload(file: UploadFile) -> tuple[bytes, str]:
    if file.content_type not in ALLOWED_UPLOAD_MIME:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="invalid_mime")
    data = await file.read()
    if len(data) == 0 or len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="invalid_size")
    name = file.filename or "upload.jpg"
    return data, name


@router.post("/{kind}")
async def upload_client_document(
    kind: str,
    case: Annotated[FamilyCase, Depends(get_client_case)],
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(require_client)],
    file: UploadFile = File(...),
) -> dict[str, str]:
    if kind not in CLIENT_UPLOAD_KINDS:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="invalid_kind")
    data, name = await _read_upload(file)
    key = save_case_file(case.id, kind, name, data)
    doc = CaseDocument(
        case_id=case.id,
        kind=kind,
        storage_key=key,
        mime=file.content_type or "application/octet-stream",
        original_filename=name,
        uploaded_by_user_id=user.id,
        available_to_client=True,
    )
    db.add(doc)
    audit(db, case_id=case.id, actor_user_id=user.id, action=f"client_upload_{kind}")
    recompute_current_stage(case, db)
    db.commit()
    return {"status": "ok", "kind": kind}


@router.get("/{kind}/download")
def download_client_document(
    kind: str,
    case: Annotated[FamilyCase, Depends(get_client_case)],
    db: Annotated[Session, Depends(get_db)],
    _: Annotated[User, Depends(require_client)],
):
    if kind not in ALL_DOCUMENT_KINDS:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="invalid_kind")
    doc = db.scalars(
        select(CaseDocument)
        .where(CaseDocument.case_id == case.id, CaseDocument.kind == kind)
        .order_by(CaseDocument.created_at.desc())
    ).first()
    if doc is None or not doc.available_to_client:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="not_available")
    try:
        path = open_case_file(doc.storage_key)
    except FileNotFoundError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="file_missing") from exc
    return FileResponse(path, media_type=doc.mime, filename=doc.original_filename)


@router.post("/staff/{case_id}/{kind}")
async def staff_upload_document(
    case_id: UUID,
    kind: str,
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(require_staff)],
    file: UploadFile = File(...),
    available_to_client: bool = True,
) -> dict[str, str]:
    if kind not in STAFF_DOWNLOAD_KINDS:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="invalid_kind")
    case = load_case_for_client(db, case_id)
    if case is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="case_not_found")
    if file.content_type not in ALLOWED_UPLOAD_MIME:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="invalid_mime")
    data = await file.read()
    if len(data) == 0 or len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="invalid_size")
    name = file.filename or f"{kind}.pdf"
    key = save_case_file(case.id, kind, name, data)
    doc = CaseDocument(
        case_id=case.id,
        kind=kind,
        storage_key=key,
        mime=file.content_type or "application/pdf",
        original_filename=name,
        uploaded_by_user_id=user.id,
        available_to_client=available_to_client,
    )
    db.add(doc)
    audit(db, case_id=case.id, actor_user_id=user.id, action=f"staff_upload_{kind}")
    recompute_current_stage(case, db)
    db.commit()
    return {"status": "ok"}