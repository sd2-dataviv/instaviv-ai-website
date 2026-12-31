"""A visitor sends the enquiry form."""

import asyncio
from typing import Any
from uuid import uuid4

import pytest
from httpx import AsyncClient
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Enquiry
from tests.conftest import LogCollector
from tests.helpers import FORM, count, send_form


async def test_enquiry_is_stored_with_everything_the_team_needs(
    visitor: AsyncClient, db: AsyncSession, log: LogCollector
) -> None:
    campaign = {f"utm_{part}": part for part in ("source", "medium", "campaign", "content")}
    response = await send_form(
        visitor, course="ai-for-kids", preferred_language="hi", utm_term="", **campaign
    )
    assert response.status_code == 201
    row = (await db.scalars(select(Enquiry))).one()
    assert response.json() == {
        "id": str(row.id),
        "course": "ai-for-kids",
        "received_at": row.created_at.isoformat().replace("+00:00", "Z"),
    }
    assert (row.name, row.email, row.phone) == (FORM["name"], FORM["email"], "+919000012345")
    assert (row.course, row.preferred_language, row.status) == ("ai-for-kids", "hi", "new")
    assert (row.consent_version, row.consented_at) == ("2026-12-30", row.created_at)
    assert (row.page_url, row.utm_term) == (FORM["page"], None)
    assert {name: getattr(row, name) for name in campaign} == campaign
    assert log.events("enquiry_stored")[0]["enquiry_id"] == str(row.id)
    for personal in ("Meera", "meera@", "12345"):
        assert personal not in log.text


async def test_same_key_and_data_is_stored_once(visitor: AsyncClient, db: AsyncSession) -> None:
    key = str(uuid4())
    first = await send_form(visitor, key)
    # The same person from another page of the site, in another spelling: the same enquiry.
    typed = {"name": " Meera  Joshi", "email": "MEERA@example.com", "phone": "+91-90000 12345"}
    again = await send_form(visitor, key, page="/hi/enroll", utm_source="newsletter", **typed)
    assert (again.status_code, again.json()) == (201, first.json())
    assert await count(db, Enquiry) == 1


async def test_same_enquiry_sent_at_the_same_moment_is_stored_once(
    visitor: AsyncClient, db: AsyncSession, log: LogCollector
) -> None:
    key = str(uuid4())
    responses = await asyncio.gather(*(send_form(visitor, key) for _ in range(5)))
    assert {response.status_code for response in responses} == {201}
    assert len({response.json()["id"] for response in responses}) == 1
    assert await count(db, Enquiry) == 1
    assert len(log.events("enquiry_stored")) == 1


@pytest.mark.parametrize(
    "change",
    [
        {"name": "Someone Else"},
        {"email": "else@example.com"},
        {"phone": "9000054321"},
        {"course": "ai-advanced"},
        {"preferred_language": "hi"},
    ],
)
async def test_same_key_with_other_data_is_refused(
    visitor: AsyncClient, db: AsyncSession, change: dict[str, str]
) -> None:
    key = str(uuid4())
    await send_form(visitor, key)
    response = await send_form(visitor, key, **change)
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "idempotency_key_reused"
    assert await count(db, Enquiry) == 1


@pytest.mark.parametrize(
    ("change", "field"),
    [
        ({"name": "A"}, "name"),
        ({"name": "<b>Meera</b>"}, "name"),
        ({"email": "meera@example"}, "email"),
        ({"phone": "12345"}, "phone"),
        ({"course": "ai-for-cats"}, "course"),
        ({"preferred_language": "xx"}, "preferred_language"),
        ({"consent": False}, "consent"),
        ({"consent_version": "x" * 41}, "consent_version"),
        ({"status": "enrolled"}, "status"),
    ],
)
async def test_invalid_input_names_the_field_and_stores_nothing(
    visitor: AsyncClient, db: AsyncSession, change: dict[str, Any], field: str
) -> None:
    response = await send_form(visitor, **change)
    assert response.status_code == 422
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    assert [problem["field"] for problem in error["details"]] == [field]
    assert set(error["details"][0]) == {"field", "code"}
    assert await count(db, Enquiry) == 0


async def test_consent_and_key_are_required(visitor: AsyncClient, db: AsyncSession) -> None:
    without_consent = {name: value for name, value in FORM.items() if name != "consent"}
    response = await visitor.post("/api/v1/enquiries", json=without_consent)
    assert response.status_code == 422
    assert response.json()["error"]["details"] == [
        {"field": "idempotency-key", "code": "missing"},
        {"field": "consent", "code": "missing"},
    ]
    assert await count(db, Enquiry) == 0


@pytest.mark.parametrize(
    ("body", "content_type"),
    [
        ("{not json", "application/json"),
        ("", "application/json"),
        ("[]", "application/json"),
        ('{"name": "\\ud800"}', "application/json"),
        ('{"name": "Meera"}', "text/plain"),
    ],
)
async def test_unreadable_body_is_refused(
    visitor: AsyncClient, body: str, content_type: str
) -> None:
    headers = {"Idempotency-Key": str(uuid4()), "Content-Type": content_type}
    response = await visitor.post("/api/v1/enquiries", content=body, headers=headers)
    assert response.status_code == 422
    assert "Meera" not in response.text


async def test_long_campaign_values_are_cut(visitor: AsyncClient, db: AsyncSession) -> None:
    response = await send_form(visitor, utm_campaign="c" * 500, page="/enroll?" + "p" * 3000)
    assert response.status_code == 201
    row = (await db.scalars(select(Enquiry))).one()
    assert row.utm_campaign == "c" * 200
    assert len(row.page_url) == 2048


async def test_trap_field_gets_a_normal_answer_and_stores_nothing(
    visitor: AsyncClient, db: AsyncSession, log: LogCollector
) -> None:
    response = await send_form(visitor, website="https://spam.example")
    assert response.status_code == 201
    assert set(response.json()) == {"id", "course", "received_at"}
    assert await count(db, Enquiry) == 0
    assert len(log.events("enquiry_trap")) == 1
    assert "spam" not in log.text


async def test_failed_insert_leaves_nothing_personal_in_answer_or_log(
    visitor: AsyncClient, db: AsyncSession, log: LogCollector
) -> None:
    """PostgreSQL quotes the whole row when a constraint fails."""
    await db.execute(
        text("ALTER TABLE enquiries ADD CONSTRAINT refuse_all CHECK (false) NOT VALID")
    )
    await db.commit()
    try:
        response = await send_form(visitor)
    finally:
        await db.execute(text("ALTER TABLE enquiries DROP CONSTRAINT refuse_all"))
        await db.commit()
    assert response.status_code == 500, "trying again would not help"
    [event] = log.events("unhandled_error")
    assert (event["sqlstate"], event["constraint"]) == ("23514", "refuse_all")
    for personal in ("Meera", "meera@", "12345"):
        assert personal not in log.text + response.text
