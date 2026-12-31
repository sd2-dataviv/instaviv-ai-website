"""Builds the people and enquiries that the tests need. All of them are made up."""

from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

from httpx import AsyncClient, Response
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import Passwords
from app.models import Enquiry, TeamMember, TeamSession

TEAM_URL = "https://team.example.in"
PUBLIC_URL = "https://www.example.in"
PASSWORD = "a password for tests"

FORM = {
    "name": "Meera Joshi",
    "email": "meera@example.com",
    "phone": "+91 90000 12345",
    "course": "ai-beginner",
    "preferred_language": "en",
    "consent": True,
    "consent_version": "2026-12-30",
    "page": "/enroll?course=ai-beginner",
}


async def send_form(client: AsyncClient, key: str | None = None, **changes: Any) -> Response:
    return await client.post(
        "/api/v1/enquiries",
        json=FORM | changes,
        headers={"Idempotency-Key": key or str(uuid4())},
    )


def build_enquiry(**changes: Any) -> Enquiry:
    values = {
        "idempotency_key": uuid4(),
        "name": "Meera Joshi",
        "email": "meera@example.com",
        "phone": "+919000012345",
        "course": "ai-beginner",
        "preferred_language": "en",
        "consent_version": "2026-12-30",
        "consented_at": datetime.now(UTC),
        "page_url": "/enroll",
    }
    return Enquiry(**values | changes)


async def save(db: AsyncSession, *rows: Any) -> None:
    db.add_all(rows)
    await db.commit()


async def add_member(db: AsyncSession, passwords: Passwords, **changes: Any) -> TeamMember:
    values = {
        "email": "asha@example.in",
        "full_name": "Asha Rao",
        "password_hash": await passwords.hash(PASSWORD),
    }
    member = TeamMember(**values | changes)
    await save(db, member)
    return member


async def sign_in(client: AsyncClient, **changes: str) -> Response:
    data = {"email": "asha@example.in", "password": PASSWORD}
    return await client.post("/api/v1/sessions", json=data | changes)


async def count(db: AsyncSession, model: type[Enquiry | TeamMember | TeamSession]) -> int:
    return (await db.scalars(select(func.count()).select_from(model))).one()


async def fresh(db: AsyncSession, member: TeamMember) -> TeamMember:
    """The row as it is now in the database."""
    await db.refresh(member)
    return member
