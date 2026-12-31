"""The team changes the status of an enquiry, without overwriting each other."""

import asyncio
from collections.abc import AsyncIterator, Coroutine
from typing import Any
from uuid import UUID, uuid4

import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient, Response
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import Passwords
from app.models import Enquiry, TeamMember
from app.services.members import MemberService
from tests.conftest import LogCollector
from tests.helpers import TEAM_URL, add_member, build_enquiry, save, sign_in


@pytest.fixture
async def enquiry(db: AsyncSession) -> Enquiry:
    enquiry = build_enquiry()
    await save(db, enquiry)
    return enquiry


@pytest.fixture
async def ravis_browser(
    app: FastAPI, db: AsyncSession, passwords: Passwords
) -> AsyncIterator[AsyncClient]:
    """A colleague of Asha, signed in on another computer."""
    await add_member(db, passwords, email="ravi@example.in", full_name="Ravi Nair")
    async with AsyncClient(
        transport=ASGITransport(app), base_url=TEAM_URL, headers={"Origin": TEAM_URL}
    ) as client:
        await sign_in(client, email="ravi@example.in")
        yield client


async def change(client: AsyncClient, enquiry_id: UUID, **body: Any) -> Response:
    return await client.patch(f"/api/v1/enquiries/{enquiry_id}", json=body)


async def test_change_records_who_and_when(
    team: AsyncClient, asha: TeamMember, enquiry: Enquiry, log: LogCollector
) -> None:
    response = await change(team, enquiry.id, status="contacted", expected_status="new")
    assert response.status_code == 200
    changed = response.json()
    assert (changed["status"], changed["status_changed_by"]) == ("contacted", "Asha Rao")
    assert changed["status_changed_at"].endswith("Z")
    page = (await team.get("/api/v1/enquiries")).json()
    assert (page["items"], page["new_count"]) == ([changed], 0)
    [event] = log.events("enquiry_status_changed")
    assert (event["enquiry_id"], event["member_id"]) == (str(enquiry.id), str(asha.id))
    assert (event["from_status"], event["to_status"]) == ("new", "contacted")


async def test_every_change_records_its_own_member_and_time(
    team: AsyncClient, ravis_browser: AsyncClient, enquiry: Enquiry
) -> None:
    first = await change(ravis_browser, enquiry.id, status="contacted", expected_status="new")
    second = await change(team, enquiry.id, status="enrolled", expected_status="contacted")
    assert (second.status_code, second.json()["status_changed_by"]) == (200, "Asha Rao")
    assert second.json()["status_changed_at"] > first.json()["status_changed_at"]
    back = await change(ravis_browser, enquiry.id, status="new", expected_status="enrolled")
    assert (back.json()["status"], back.json()["status_changed_by"]) == ("new", "Ravi Nair")


async def test_change_by_a_colleague_in_between_is_shown_not_overwritten(
    team: AsyncClient, ravis_browser: AsyncClient, enquiry: Enquiry
) -> None:
    first = await change(ravis_browser, enquiry.id, status="enrolled", expected_status="new")
    for wanted in ("contacted", "enrolled"):
        response = await change(team, enquiry.id, status=wanted, expected_status="new")
        assert response.status_code == 409
        assert response.json()["error"]["code"] == "status_changed"
        assert response.json()["error"]["details"] == {
            "status": "enrolled",
            "status_changed_by": "Ravi Nair",
            "status_changed_at": first.json()["status_changed_at"],
        }


async def at_the_same_moment(
    db: AsyncSession, *changes: Coroutine[Any, Any, Response]
) -> list[Response]:
    # Holding the row makes all requests wait at the same place.
    await db.execute(select(Enquiry.id).with_for_update())
    requests = asyncio.gather(*changes)
    waiting = text("SELECT count(*) FROM pg_locks WHERE NOT granted")
    async with asyncio.timeout(5):
        while (await db.scalars(waiting)).one() < len(changes):  # noqa: ASYNC110 - no event
            await asyncio.sleep(0.01)
    await db.commit()
    return await requests


async def test_two_colleagues_at_the_same_moment_one_wins(
    team: AsyncClient, ravis_browser: AsyncClient, enquiry: Enquiry, db: AsyncSession
) -> None:
    answers = await at_the_same_moment(
        db,
        change(team, enquiry.id, status="contacted", expected_status="new"),
        change(ravis_browser, enquiry.id, status="closed", expected_status="new"),
    )
    won, lost = sorted(answers, key=lambda answer: answer.status_code)
    assert (won.status_code, lost.status_code) == (200, 409)
    details = lost.json()["error"]["details"]
    assert details["status_changed_by"] in ("Asha Rao", "Ravi Nair")
    assert details == {field: won.json()[field] for field in details}


async def test_same_change_twice_at_the_same_moment(
    team: AsyncClient, enquiry: Enquiry, db: AsyncSession
) -> None:
    first, second = await at_the_same_moment(
        db,
        change(team, enquiry.id, status="contacted", expected_status="new"),
        change(team, enquiry.id, status="contacted", expected_status="new"),
    )
    assert (first.status_code, second.status_code) == (200, 200)
    assert first.json() == second.json()
    assert first.json()["status_changed_by"] == "Asha Rao"


async def test_repeating_a_change_is_not_a_conflict(
    team: AsyncClient, enquiry: Enquiry, log: LogCollector
) -> None:
    first = await change(team, enquiry.id, status="contacted", expected_status="new")
    again = await change(team, enquiry.id, status="contacted", expected_status="new")
    same = await change(team, enquiry.id, status="contacted", expected_status="contacted")
    assert (again.status_code, same.status_code) == (200, 200)
    assert again.json() == same.json() == first.json()
    assert len(log.events("enquiry_status_changed")) == 1


async def test_unknown_enquiry_and_invalid_input(team: AsyncClient, enquiry: Enquiry) -> None:
    missing = await change(team, uuid4(), status="contacted", expected_status="new")
    assert (missing.status_code, missing.json()["error"]["code"]) == (404, "not_found")
    for body in (
        {"status": "contacted"},
        {"status": "lost", "expected_status": "new"},
        {"status": "contacted", "expected_status": "new", "name": "Someone else"},
    ):
        assert (await change(team, enquiry.id, **body)).status_code == 422
    not_an_id = await team.patch("/api/v1/enquiries/1", json={})
    assert not_an_id.status_code == 422


async def test_name_stays_visible_after_a_member_is_disabled(
    team: AsyncClient, ravis_browser: AsyncClient, enquiry: Enquiry, db: AsyncSession
) -> None:
    await change(ravis_browser, enquiry.id, status="contacted", expected_status="new")
    await MemberService(db).disable("ravi@example.in")
    [item] = (await team.get("/api/v1/enquiries")).json()["items"]
    assert item["status_changed_by"] == "Ravi Nair"
