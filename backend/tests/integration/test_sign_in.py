"""Signing in to the team page and out again."""

import asyncio
from datetime import UTC, datetime, timedelta
from typing import Literal

import pytest
import time_machine
from argon2 import PasswordHasher
from fastapi import FastAPI
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import SESSION_COOKIE, get_passwords
from app.core.security import Passwords, hash_token
from app.models import TeamMember, TeamSession
from tests.conftest import LogCollector
from tests.helpers import add_member, count, fresh, sign_in

CURRENT = "/api/v1/sessions/current"
WRONG = "not the password"


def in_future(**time: float) -> time_machine.travel:
    return time_machine.travel(datetime.now(UTC) + timedelta(**time))


async def test_sign_in_sets_a_strict_cookie_and_stores_only_its_hash(
    team_page: AsyncClient, asha: TeamMember, db: AsyncSession, log: LogCollector
) -> None:
    response = await sign_in(team_page, email=" Asha@Example.IN ")
    assert response.status_code == 200
    assert response.json() == {"full_name": "Asha Rao", "email": "asha@example.in"}
    name_and_token, *attributes = response.headers["set-cookie"].split("; ")
    name, token = name_and_token.split("=", 1)
    assert name == SESSION_COOKIE == "__Host-team_session"
    assert {part.lower() for part in attributes} == {
        "httponly", "secure", "samesite=strict", "path=/", "max-age=43200"
    }  # fmt: skip
    session = (await db.scalars(select(TeamSession))).one()
    assert (session.token_hash, session.team_member_id) == (hash_token(token), asha.id)
    assert (await fresh(db, asha)).last_sign_in_at is not None
    assert log.events("sign_in")[0]["member_id"] == str(asha.id)
    for secret in (token, "asha@"):
        assert secret not in log.text
    assert (await team_page.get(CURRENT)).json()["full_name"] == "Asha Rao"


class CountingHasher(PasswordHasher):
    """Counts the checks that really cost time. A damaged hash would be refused at once."""

    checks = 0

    def verify(self, hash: str | bytes, password: str | bytes) -> Literal[True]:
        self.checks += str(hash).startswith("$argon2id$v=19$")
        return super().verify(hash, password)


async def test_every_failure_costs_the_same_and_gets_the_same_answer(
    app: FastAPI,
    team_page: AsyncClient,
    db: AsyncSession,
    passwords: Passwords,
    log: LogCollector,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    later = datetime.now(UTC) + timedelta(minutes=5)
    await add_member(db, passwords)
    await add_member(db, passwords, email="disabled@example.in", is_active=False)
    await add_member(db, passwords, email="locked@example.in", locked_until=later)
    await add_member(db, passwords, email="new@example.in", password_hash=None)
    hasher = CountingHasher(time_cost=1, memory_cost=8, parallelism=1)
    counted = Passwords(hasher)
    monkeypatch.setitem(app.dependency_overrides, get_passwords, lambda: counted)

    answers = [
        await sign_in(team_page, password=WRONG),
        await sign_in(team_page, email="disabled@example.in"),
        await sign_in(team_page, email="locked@example.in"),
        await sign_in(team_page, email="new@example.in"),
        await sign_in(team_page, email="nobody@example.in"),
        await sign_in(team_page, email="\x00\u200b'--"),
    ]
    assert {answer.status_code for answer in answers} == {401}
    assert len({str(answer.json()["error"]) for answer in answers}) == 1
    assert answers[0].json()["error"]["code"] == "sign_in_failed"
    assert not any("set-cookie" in answer.headers for answer in answers)
    assert hasher.checks == len(answers)
    assert [event["reason"] for event in log.events("sign_in_failed")] == [
        "wrong_password", "disabled", "locked", "no_password", "unknown_account", "unknown_account"
    ]  # fmt: skip
    for personal in ("asha@", "nobody@", WRONG):
        assert personal not in log.text


async def test_five_wrong_passwords_lock_the_account_for_15_minutes(
    team_page: AsyncClient, asha: TeamMember, log: LogCollector
) -> None:
    for _ in range(2):
        for _ in range(4):
            await sign_in(team_page, password=WRONG)
        assert (await sign_in(team_page)).status_code == 200, "ends the count of wrong ones"
    for _ in range(5):
        await sign_in(team_page, password=WRONG)
    assert [event["member_id"] for event in log.events("account_locked")] == [str(asha.id)]
    assert (await sign_in(team_page)).status_code == 401
    assert (await team_page.get(CURRENT)).status_code == 200, "an open session continues"
    with in_future(minutes=14, seconds=50):
        assert (await sign_in(team_page)).status_code == 401
    with in_future(minutes=15, seconds=1):
        for _ in range(4):
            await sign_in(team_page, password=WRONG)
        assert (await sign_in(team_page)).status_code == 200, "counting starts again"


async def test_wrong_passwords_at_the_same_moment_are_all_counted(
    team_page: AsyncClient, asha: TeamMember, log: LogCollector
) -> None:
    await asyncio.gather(*(sign_in(team_page, password=WRONG) for _ in range(5)))
    assert len(log.events("account_locked")) == 1
    assert (await sign_in(team_page)).status_code == 401


async def test_session_ends_after_12_hours(team: AsyncClient, db: AsyncSession) -> None:
    # Sent by hand, because the client would drop the cookie by itself.
    cookie = {"Cookie": f"{SESSION_COOKIE}={team.cookies[SESSION_COOKIE]}"}
    team.cookies.clear()
    with in_future(hours=11, minutes=59):
        assert (await team.get(CURRENT, headers=cookie)).status_code == 200
    with in_future(hours=12, seconds=1):
        assert (await team.get(CURRENT, headers=cookie)).status_code == 401
        await sign_in(team)
    assert await count(db, TeamSession) == 1, "the next sign-in removes expired sessions"


async def test_signing_in_ends_the_session_that_this_browser_had_before(
    team: AsyncClient, passwords: Passwords, db: AsyncSession
) -> None:
    """Nobody could end it any more: the browser has forgotten its cookie."""
    await add_member(db, passwords, email="ravi@example.in", full_name="Ravi Nair")
    before = {"Cookie": f"{SESSION_COOKIE}={team.cookies[SESSION_COOKIE]}"}
    assert (await sign_in(team, email="ravi@example.in", password=WRONG)).status_code == 401
    assert (await team.get(CURRENT)).json()["full_name"] == "Asha Rao"
    assert (await sign_in(team, email="ravi@example.in")).status_code == 200
    assert (await team.get(CURRENT)).json()["full_name"] == "Ravi Nair"
    assert (await team.get(CURRENT, headers=before)).status_code == 401


async def test_sign_out_ends_only_this_session(
    team: AsyncClient, db: AsyncSession, log: LogCollector
) -> None:
    first = team.cookies[SESSION_COOKIE]
    team.cookies.clear()  # as in another browser
    await sign_in(team)
    second = {"Cookie": f"{SESSION_COOKIE}={team.cookies[SESSION_COOKIE]}"}
    response = await team.delete(CURRENT)
    assert response.status_code == 204
    assert SESSION_COOKIE not in team.cookies
    assert "secure" in response.headers["set-cookie"].lower()
    assert len(log.events("sign_out")) == 1
    assert (await team.get(CURRENT, headers=second)).status_code == 401
    other = {"Cookie": f"{SESSION_COOKIE}={first}"}
    assert (await team.get(CURRENT, headers=other)).status_code == 200


async def test_sign_in_fails_when_the_password_changes_during_the_check(
    app: FastAPI,
    team_page: AsyncClient,
    asha: TeamMember,
    db: AsyncSession,
    passwords: Passwords,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    check = passwords.matches

    async def slow_check(password: str, password_hash: str | None) -> bool:
        result = await check(password, password_hash)
        asha.password_hash = await passwords.hash("a completely new one")
        await db.commit()
        return result

    monkeypatch.setattr(passwords, "matches", slow_check)
    assert (await sign_in(team_page)).status_code == 401
    assert (await fresh(db, asha)).failed_sign_ins == 0
