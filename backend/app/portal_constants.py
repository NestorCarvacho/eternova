from typing import Literal

STAGE_KEYS: tuple[str, ...] = (
    "contract_signature",
    "document_upload",
    "document_authorization",
    "civil_registry",
    "cremation_date",
    "urn_selection",
    "anfora_delivery",
    "obituary",
)

StageKey = Literal[
    "contract_signature",
    "document_upload",
    "document_authorization",
    "civil_registry",
    "cremation_date",
    "urn_selection",
    "anfora_delivery",
    "obituary",
]

CLIENT_UPLOAD_KINDS: frozenset[str] = frozenset(
    {"death_cert", "applicant_id", "deceased_id"}
)

STAFF_DOWNLOAD_KINDS: frozenset[str] = frozenset(
    {"contract_signed", "burial_permit", "cremation_cert"}
)

ALL_DOCUMENT_KINDS: frozenset[str] = CLIENT_UPLOAD_KINDS | STAFF_DOWNLOAD_KINDS

ALLOWED_UPLOAD_MIME = frozenset({"image/jpeg", "application/pdf"})
MAX_UPLOAD_BYTES = 10 * 1024 * 1024