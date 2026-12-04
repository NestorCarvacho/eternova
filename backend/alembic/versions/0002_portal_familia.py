"""portal familia tables"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0002_portal_familia"
down_revision: str | None = "0001_leads"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("email", sa.String(length=254), nullable=False),
        sa.Column("password_hash", sa.String(length=256), nullable=False),
        sa.Column("role", sa.String(length=16), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)

    op.create_table(
        "family_cases",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("client_user_id", sa.Uuid(as_uuid=True), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("plan_slug", sa.String(length=40), nullable=False),
        sa.Column("deceased_name", sa.String(length=160), nullable=True),
        sa.Column("current_stage_key", sa.String(length=40), nullable=False),
        sa.Column("documents_approved", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("virtual_shop_url", sa.String(length=512), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_family_cases_client_user_id", "family_cases", ["client_user_id"])

    op.create_table(
        "case_timeline_stages",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("case_id", sa.Uuid(as_uuid=True), sa.ForeignKey("family_cases.id", ondelete="CASCADE"), nullable=False),
        sa.Column("stage_key", sa.String(length=40), nullable=False),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("display_date", sa.Date(), nullable=True),
    )
    op.create_index("ix_case_timeline_stages_case_id", "case_timeline_stages", ["case_id"])

    op.create_table(
        "case_documents",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("case_id", sa.Uuid(as_uuid=True), sa.ForeignKey("family_cases.id", ondelete="CASCADE"), nullable=False),
        sa.Column("kind", sa.String(length=32), nullable=False),
        sa.Column("storage_key", sa.String(length=512), nullable=False),
        sa.Column("mime", sa.String(length=80), nullable=False),
        sa.Column("original_filename", sa.String(length=255), nullable=False),
        sa.Column("uploaded_by_user_id", sa.Uuid(as_uuid=True), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("available_to_client", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_case_documents_case_id", "case_documents", ["case_id"])

    op.create_table(
        "authorized_persons",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("case_id", sa.Uuid(as_uuid=True), sa.ForeignKey("family_cases.id", ondelete="CASCADE"), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("relationship_label", sa.String(length=80), nullable=False),
        sa.Column("phone", sa.String(length=30), nullable=False),
        sa.Column("sort_order", sa.Integer(), nullable=False, server_default="0"),
    )
    op.create_index("ix_authorized_persons_case_id", "authorized_persons", ["case_id"])

    op.create_table(
        "cremation_schedules",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("case_id", sa.Uuid(as_uuid=True), sa.ForeignKey("family_cases.id", ondelete="CASCADE"), nullable=False, unique=True),
        sa.Column("scheduled_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("published_to_client", sa.Boolean(), nullable=False, server_default=sa.false()),
    )

    op.create_table(
        "urn_selections",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("case_id", sa.Uuid(as_uuid=True), sa.ForeignKey("family_cases.id", ondelete="CASCADE"), nullable=False, unique=True),
        sa.Column("shop_visited_at", sa.DateTime(timezone=True), nullable=True),
    )

    op.create_table(
        "anfora_deliveries",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("case_id", sa.Uuid(as_uuid=True), sa.ForeignKey("family_cases.id", ondelete="CASCADE"), nullable=False, unique=True),
        sa.Column("mode", sa.String(length=16), nullable=True),
        sa.Column("address", sa.String(length=300), nullable=True),
        sa.Column("scheduled_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("delivery_locked_at", sa.DateTime(timezone=True), nullable=True),
    )

    op.create_table(
        "audit_logs",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("case_id", sa.Uuid(as_uuid=True), sa.ForeignKey("family_cases.id", ondelete="SET NULL"), nullable=True),
        sa.Column("actor_user_id", sa.Uuid(as_uuid=True), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("action", sa.String(length=64), nullable=False),
        sa.Column("metadata_json", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_audit_logs_case_id", "audit_logs", ["case_id"])


def downgrade() -> None:
    op.drop_table("audit_logs")
    op.drop_table("anfora_deliveries")
    op.drop_table("urn_selections")
    op.drop_table("cremation_schedules")
    op.drop_table("authorized_persons")
    op.drop_table("case_documents")
    op.drop_table("case_timeline_stages")
    op.drop_table("family_cases")
    op.drop_index("ix_users_email", table_name="users")
    op.drop_table("users")