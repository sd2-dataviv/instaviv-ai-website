"""create enquiries and team

Revision ID: 1efad95dc6a5
Revises:
Create Date: 2026-12-30 20:55:09.301519
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "1efad95dc6a5"
down_revision: str | Sequence[str] | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "team_members",
        sa.Column("id", sa.Uuid(), server_default=sa.text("gen_random_uuid()"), nullable=False),
        sa.Column("email", sa.String(length=254), nullable=False),
        sa.Column("full_name", sa.String(length=80), nullable=False),
        sa.Column("password_hash", sa.String(length=255), nullable=True),
        sa.Column("setup_token_hash", sa.String(length=64), nullable=True),
        sa.Column("setup_expires_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column("failed_sign_ins", sa.Integer(), server_default=sa.text("0"), nullable=False),
        sa.Column("locked_until", sa.DateTime(timezone=True), nullable=True),
        sa.Column("last_sign_in_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "(setup_token_hash IS NULL) = (setup_expires_at IS NULL)",
            name=op.f("ck_team_members_setup_complete"),
        ),
        sa.CheckConstraint("email = lower(email)", name=op.f("ck_team_members_email_lower_case")),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_team_members")),
        sa.UniqueConstraint("email", name=op.f("uq_team_members_email")),
        sa.UniqueConstraint("setup_token_hash", name=op.f("uq_team_members_setup_token_hash")),
    )
    op.create_table(
        "enquiries",
        sa.Column("id", sa.Uuid(), server_default=sa.text("gen_random_uuid()"), nullable=False),
        sa.Column("idempotency_key", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=80), nullable=False),
        sa.Column("email", sa.String(length=120), nullable=False),
        sa.Column("phone", sa.String(length=16), nullable=False),
        sa.Column("course", sa.String(length=32), nullable=False),
        sa.Column("preferred_language", sa.String(length=32), nullable=False),
        sa.Column("consent_version", sa.String(length=40), nullable=False),
        sa.Column("consented_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("page_url", sa.String(length=2048), nullable=False),
        sa.Column("utm_source", sa.String(length=200), nullable=True),
        sa.Column("utm_medium", sa.String(length=200), nullable=True),
        sa.Column("utm_campaign", sa.String(length=200), nullable=True),
        sa.Column("utm_term", sa.String(length=200), nullable=True),
        sa.Column("utm_content", sa.String(length=200), nullable=True),
        sa.Column("status", sa.String(length=32), server_default="new", nullable=False),
        sa.Column("status_changed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("status_changed_by", sa.Uuid(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint("phone ~ '^[+]?[0-9]{10,15}$'", name=op.f("ck_enquiries_phone_digits")),
        sa.CheckConstraint(
            "course IN ('ai-for-kids', 'ai-beginner', 'ai-intermediate', 'ai-advanced', "
            "'ai-for-adults', 'not-sure')",
            name=op.f("ck_enquiries_course"),
        ),
        sa.CheckConstraint(
            "preferred_language IN ('en', 'hi', 'other')",
            name=op.f("ck_enquiries_preferred_language"),
        ),
        sa.CheckConstraint(
            "status IN ('new', 'contacted', 'enrolled', 'closed')",
            name=op.f("ck_enquiries_status"),
        ),
        sa.CheckConstraint("email = lower(email)", name=op.f("ck_enquiries_email_lower_case")),
        sa.ForeignKeyConstraint(
            ["status_changed_by"],
            ["team_members.id"],
            name=op.f("fk_enquiries_status_changed_by_team_members"),
            ondelete="SET NULL",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_enquiries")),
        sa.UniqueConstraint("idempotency_key", name=op.f("uq_enquiries_idempotency_key")),
    )
    op.create_index(
        "ix_enquiries_created_at_id",
        "enquiries",
        [sa.literal_column("created_at DESC"), sa.literal_column("id DESC")],
        unique=False,
    )
    op.create_index(
        op.f("ix_enquiries_status_changed_by"), "enquiries", ["status_changed_by"], unique=False
    )
    op.create_table(
        "team_sessions",
        sa.Column("id", sa.Uuid(), server_default=sa.text("gen_random_uuid()"), nullable=False),
        sa.Column("team_member_id", sa.Uuid(), nullable=False),
        sa.Column("token_hash", sa.String(length=64), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["team_member_id"],
            ["team_members.id"],
            name=op.f("fk_team_sessions_team_member_id_team_members"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_team_sessions")),
        sa.UniqueConstraint("token_hash", name=op.f("uq_team_sessions_token_hash")),
    )
    op.create_index(
        op.f("ix_team_sessions_team_member_id"), "team_sessions", ["team_member_id"], unique=False
    )


def downgrade() -> None:
    op.execute(
        """
        DO $$ BEGIN
            IF EXISTS (SELECT 1 FROM enquiries) THEN
                RAISE EXCEPTION 'Not done: enquiries is not empty, and this is the only copy';
            END IF;
        END $$
        """
    )
    op.drop_index(op.f("ix_team_sessions_team_member_id"), table_name="team_sessions")
    op.drop_table("team_sessions")
    op.drop_index(op.f("ix_enquiries_status_changed_by"), table_name="enquiries")
    op.drop_index("ix_enquiries_created_at_id", table_name="enquiries")
    op.drop_table("enquiries")
    op.drop_table("team_members")
