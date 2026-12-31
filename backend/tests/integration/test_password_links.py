"""A member chooses the password through a one-time link."""

import asyncio
import json
from datetime import UTC, datetime, timedelta

import pytest
import time_machine
from httpx import AsyncClient, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import SESSION_COOKIE
from app.models import TeamMember, TeamSession
from app.services.members import MemberService
from tests.conftest import LogCollector
from tests.helpers import PASSWORD, count, sign_in

NEW_PASSWORD = "नया पासवर्ड 2026"  # 16 characters


async def choose(client: AsyncClient, token: str, password: str = NEW_PASSWORD) -> Response:
    return await client.post("/api/v1/passwords", json={"token": token, "password": password})


async def test_link_works_once(team_page: AsyncClient, db: AsyncSession, log: LogCollector) -> None:
    token = await MemberService(db).add("Ravi@Example.IN", "Ravi Nair")
    assert (await sign_in(team_page, email="ravi@example.in")).status_code == 401
    response = await choose(team_page, token)
    assert (response.status_code, response.content) == (204, b"")
    signed_in = await sign_in(team_page, email="ravi@example.in", password=NEW_PASSWORD)
    assert signed_in.json() == {"full_name": "Ravi Nair", "email": "ravi@example.in"}

    again = await choose(team_page, token, "yet another password")
    assert (again.status_code, again.json()["error"]["code"]) == (400, "invalid_link")
    assert len(log.events("password_set")) == 1
    for secret in (token, NEW_PASSWORD, "ravi@"):
        assert secret.lower() not in log.text.lower()


async def test_link_used_twice_at_the_same_moment_works_once(
    team_page: AsyncClient, db: AsyncSession
) -> None:
    token = await MemberService(db).add("ravi@example.in", "Ravi Nair")
    responses = await asyncio.gather(*(choose(team_page, token) for _ in range(4)))
    assert sorted(response.status_code for response in responses) == [204, 400, 400, 400]


async def test_unusable_links_all_get_the_same_answer(
    team_page: AsyncClient, asha: TeamMember, db: AsyncSession
) -> None:
    members = MemberService(db)
    replaced = await members.add("ravi@example.in", "Ravi Nair")
    expired = await members.reset_password("ravi@example.in")
    withdrawn = await members.reset_password(asha.email)
    await members.disable(asha.email)
    answers = [await choose(team_page, token) for token in ("made-up", replaced, withdrawn)]
    await members.enable(asha.email)
    answers.append(await choose(team_page, withdrawn))
    with time_machine.travel(datetime.now(UTC) + timedelta(hours=24, seconds=1)):
        answers.append(await choose(team_page, expired))
    assert {answer.status_code for answer in answers} == {400}
    assert len({str(answer.json()["error"]) for answer in answers}) == 1
    with time_machine.travel(datetime.now(UTC) + timedelta(hours=23, minutes=59)):
        assert (await choose(team_page, expired)).status_code == 204


async def test_short_password_is_refused_and_the_link_stays_usable(
    team_page: AsyncClient, db: AsyncSession
) -> None:
    token = await MemberService(db).add("ravi@example.in", "Ravi Nair")
    response = await choose(team_page, token, "elevenchars")
    assert response.status_code == 422
    assert response.json()["error"]["details"] == [{"field": "password", "code": "too_short"}]
    assert "elevenchars" not in response.text
    assert (await choose(team_page, token)).status_code == 204


@pytest.mark.parametrize("password", ["Instaviv@123", "Ravi.Nair@2026"])
async def test_password_that_is_easy_to_guess_is_refused_and_the_link_stays_usable(
    team_page: AsyncClient, db: AsyncSession, log: LogCollector, password: str
) -> None:
    token = await MemberService(db).add("ravi@example.in", "Ravi Nair")
    response = await choose(team_page, token, password)
    assert response.status_code == 422
    assert response.json()["error"]["details"] == [{"field": "password", "code": "easy_to_guess"}]
    assert password not in response.text + log.text
    assert (await choose(team_page, token)).status_code == 204


@pytest.mark.parametrize("field", ["token", "password"])
async def test_text_that_cannot_be_hashed_is_refused(team_page: AsyncClient, field: str) -> None:
    body = {"token": "x", "password": "long enough password", field: "\ud800" * 12}
    headers = {"Content-Type": "application/json"}
    response = await team_page.post("/api/v1/passwords", content=json.dumps(body), headers=headers)
    assert response.status_code == 422
    assert response.json()["error"]["details"] == [{"field": field, "code": "value_error"}]


async def test_choosing_a_password_signs_a_colleague_out_of_this_browser(
    team: AsyncClient, db: AsyncSession
) -> None:
    """Otherwise the new member would go on under the name of whoever used the computer before."""
    token = await MemberService(db).add("ravi@example.in", "Ravi Nair")
    before = {"Cookie": f"{SESSION_COOKIE}={team.cookies[SESSION_COOKIE]}"}
    assert (await choose(team, "made-up")).status_code == 400
    assert (await team.get("/api/v1/sessions/current")).json()["full_name"] == "Asha Rao"
    assert (await choose(team, token)).status_code == 204
    assert SESSION_COOKIE not in team.cookies
    # The answer may have been lost on the way, and with it the order to forget the cookie.
    assert (await team.get("/api/v1/sessions/current", headers=before)).status_code == 401


async def test_reset_ends_the_old_password_and_all_sessions_at_once(
    team: AsyncClient, asha: TeamMember, db: AsyncSession
) -> None:
    token = await MemberService(db).reset_password(asha.email)
    assert (await team.get("/api/v1/sessions/current")).status_code == 401
    assert (await sign_in(team)).status_code == 401
    assert (await choose(team, token)).status_code == 204
    assert (await sign_in(team, password=NEW_PASSWORD)).status_code == 200


async def test_new_password_ends_sessions_the_lock_and_the_count_of_wrong_ones(
    team: AsyncClient, asha: TeamMember, db: AsyncSession
) -> None:
    token = await MemberService(db).reset_password(asha.email)
    asha.locked_until = datetime.now(UTC) + timedelta(minutes=10)
    asha.failed_sign_ins = 4
    db.add(TeamSession(team_member_id=asha.id, token_hash="0" * 64, expires_at=asha.locked_until))
    await db.commit()
    assert (await choose(team, token)).status_code == 204
    assert await count(db, TeamSession) == 0
    assert (await sign_in(team, password=PASSWORD)).status_code == 401
    assert (await sign_in(team, password=NEW_PASSWORD)).status_code == 200
