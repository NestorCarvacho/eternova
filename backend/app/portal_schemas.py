from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, Field, field_validator


class LoginIn(BaseModel):
    email: str = Field(max_length=254)
    password: str = Field(min_length=4, max_length=128)


class LoginOut(BaseModel):
    access_token: str
    role: str
    email: str


class TimelineStageOut(BaseModel):
    stage_key: str
    completed: bool
    display_date: date | None
    is_current: bool


class DocumentSlotOut(BaseModel):
    kind: str
    uploaded: bool
    available_to_client: bool
    filename: str | None
    updated_at: datetime | None


class AuthorizedPersonOut(BaseModel):
    id: UUID
    name: str
    relationship_label: str
    phone: str
    sort_order: int


class AuthorizedPersonIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    relationship_label: str = Field(min_length=2, max_length=80)
    phone: str = Field(min_length=8, max_length=30)

    @field_validator("phone")
    @classmethod
    def phone_digits(cls, value: str) -> str:
        digits = "".join(ch for ch in value if ch.isdigit())
        if len(digits) < 8 or len(digits) > 15:
            raise ValueError("invalid_phone")
        return value.strip()


class CremationOut(BaseModel):
    scheduled_at: datetime | None
    published: bool
    cert_available: bool


class UrnOut(BaseModel):
    shop_url: str
    shop_visited: bool


class DeliveryOut(BaseModel):
    mode: str | None
    address: str | None
    scheduled_at: datetime | None
    locked: bool


class CaseOut(BaseModel):
    case_id: UUID
    plan_slug: str
    deceased_name: str | None
    current_stage_key: str
    documents_approved: bool
    timeline: list[TimelineStageOut]
    documents: list[DocumentSlotOut]
    authorized_persons: list[AuthorizedPersonOut]
    cremation: CremationOut
    urn: UrnOut
    delivery: DeliveryOut
    obituary_coming_soon: bool = True


class DeliveryUpdateIn(BaseModel):
    mode: str = Field(pattern="^(pickup|delivery)$")
    address: str | None = Field(default=None, max_length=300)
    scheduled_at: datetime

    @field_validator("address")
    @classmethod
    def address_for_delivery(cls, value: str | None, info) -> str | None:
        mode = info.data.get("mode")
        if mode == "delivery" and (not value or len(value.strip()) < 5):
            raise ValueError("address_required")
        return value.strip() if value else None


class StaffCaseSummary(BaseModel):
    case_id: UUID
    client_email: str
    deceased_name: str | None
    current_stage_key: str
    documents_approved: bool


class StaffApproveDocumentsIn(BaseModel):
    approved: bool


class StaffCremationIn(BaseModel):
    scheduled_at: datetime
    publish: bool = True


class StaffLockDeliveryIn(BaseModel):
    lock: bool = True