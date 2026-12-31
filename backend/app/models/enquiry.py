"""An enquiry sent through the website, with the team's follow-up."""

from datetime import datetime
from enum import StrEnum
from uuid import UUID

from sqlalchemy import CheckConstraint, Enum, ForeignKey, Index, String, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base
from app.models.enums import Course, EnquiryStatus, PreferredLanguage
from app.models.team import TeamMember


def _one_of(values: type[StrEnum], name: str) -> Enum:
    """Text with a CHECK constraint. Unlike a PostgreSQL enum it can also lose a value later."""
    return Enum(
        values,
        name=name,
        native_enum=False,
        create_constraint=True,
        length=32,
        values_callable=lambda members: [member.value for member in members],
    )


class Enquiry(Base):
    __tablename__ = "enquiries"
    __table_args__ = (
        # The team's list: newest first, the id decides between enquiries of the same moment.
        Index("ix_enquiries_created_at_id", text("created_at DESC"), text("id DESC")),
        # Finding a person relies on these two, also after a correction by hand.
        CheckConstraint("email = lower(email)", name="email_lower_case"),
        CheckConstraint("phone ~ '^[+]?[0-9]{10,15}$'", name="phone_digits"),
    )

    idempotency_key: Mapped[UUID] = mapped_column(unique=True)
    name: Mapped[str] = mapped_column(String(80))
    email: Mapped[str] = mapped_column(String(120))
    # Digits, with a leading "+" when the visitor typed one.
    phone: Mapped[str] = mapped_column(String(16))
    course: Mapped[Course] = mapped_column(_one_of(Course, "course"))
    preferred_language: Mapped[PreferredLanguage] = mapped_column(
        _one_of(PreferredLanguage, "preferred_language")
    )
    # Which wording the visitor agreed to, and when.
    consent_version: Mapped[str] = mapped_column(String(40))
    consented_at: Mapped[datetime]
    page_url: Mapped[str] = mapped_column(String(2048))
    utm_source: Mapped[str | None] = mapped_column(String(200))
    utm_medium: Mapped[str | None] = mapped_column(String(200))
    utm_campaign: Mapped[str | None] = mapped_column(String(200))
    utm_term: Mapped[str | None] = mapped_column(String(200))
    utm_content: Mapped[str | None] = mapped_column(String(200))
    status: Mapped[EnquiryStatus] = mapped_column(
        _one_of(EnquiryStatus, "status"),
        default=EnquiryStatus.NEW,
        server_default=EnquiryStatus.NEW.value,
    )
    status_changed_at: Mapped[datetime | None]
    status_changed_by_id: Mapped[UUID | None] = mapped_column(
        "status_changed_by", ForeignKey("team_members.id", ondelete="SET NULL"), index=True
    )

    # Every query says whether it needs the member, so nothing is loaded by surprise.
    status_changed_by: Mapped[TeamMember | None] = relationship(lazy="raise")
