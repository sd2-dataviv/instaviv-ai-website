"""Nobody but a signed-in team member on the team page reaches enquiries."""

from collections.abc import Awaitable, Callable
from datetime import UTC, datetime, timedelta
from typing import Any
from uuid import uuid4

import pytest
from httpx import AsyncClient
from sqlalchemy import update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import SESSION_COOKIE
from app.core.exceptions import PermissionDeniedError
from app.models import TeamMember, TeamSession
from app.schemas.enquiry import EnquiryStatusUpdate
from app.services.enquiries import EnquiryService
from tests.conftest import LogCollector
from tests.helpers import PUBLIC_URL, build_enquiry, save, sign_in

CHANGE = {"status": "contacted", "expected_status": "new"}
READS: list[tuple[str, str, Any]] = [
    ("GET", "/api/v1/enquiries", None),
    ("GET", "/api/v1/enquiries/export", None),
    ("GET", "/api/v1/sessions/current", None),
]
FROM_THE_TEAM_PAGE_ONLY: list[tuple[str, str, Any]] = [
    ("POST", "/api/v1/enquiries/search", {"text": "Meera"}),
    ("PATCH", f"/api/v1/enquiries/{uuid4()}", CHANGE),
    ("DELETE", "/api/v1/sessions/current", None),
]
OPEN_TO_MEMBERS_WITHOUT_SESSION: list[tuple[str, str, Any]] = [
    ("POST", "/api/v1/sessions", {"email": "asha@example.in", "password": "x"}),
    ("POST", "/api/v1/passwords", {"token": "x", "password": "long enough password"}),
]


async def no_cookie(client: AsyncClient, db: AsyncSession) -> None:
    client.cookies.clear()


async def made_up(client: AsyncClient, db: AsyncSession) -> None:
    client.cookies.clear()
    client.headers["Cookie"] = f"{SESSION_COOKIE}=made-up"


async def expired(client: AsyncClient, db: AsyncSession) -> None:
    past = datetime.now(UTC) - timedelta(seconds=1)
    await db.execute(update(TeamSession).values(expires_at=past))
    await db.commit()


async def signed_out(client: AsyncClient, db: AsyncSession) -> None:
    cookie = client.cookies[SESSION_COOKIE]
    await client.delete("/api/v1/sessions/current")
    client.headers["Cookie"] = f"{SESSION_COOKIE}={cookie}"


async def disabled(client: AsyncClient, db: AsyncSession) -> None:
    # Only the flag, to see that it is checked and not just the missing session.
    await db.execute(update(TeamMember).values(is_active=False))
    await db.commit()


@pytest.mark.parametrize("spoil", [no_cookie, made_up, expired, signed_out, disabled])
async def test_team_endpoints_refuse_everyone_without_a_valid_session(
    team: AsyncClient,
    db: AsyncSession,
    spoil: Callable[[AsyncClient, AsyncSession], Awaitable[None]],
) -> None:
    await save(db, build_enquiry())
    await spoil(team, db)
    for method, path, body in READS + FROM_THE_TEAM_PAGE_ONLY:
        response = await team.request(method, path, json=body)
        assert (method, path, response.status_code) == (method, path, 401)
        assert response.json()["error"]["code"] == "unauthenticated"
        assert "Meera" not in response.text


@pytest.mark.parametrize(
    "origin",
    [
        None,
        "null",
        PUBLIC_URL,
        "https://evil.example",
        "http://team.example.in",
        "https://team.example.in:8443",
        "https://team.example.in.evil.example",
    ],
)
async def test_other_origins_are_refused_even_with_a_valid_session(
    team: AsyncClient, log: LogCollector, origin: str | None
) -> None:
    del team.headers["Origin"]
    headers = {"Origin": origin} if origin else {}
    for method, path, body in FROM_THE_TEAM_PAGE_ONLY + OPEN_TO_MEMBERS_WITHOUT_SESSION:
        response = await team.request(method, path, json=body, headers=headers)
        assert (method, path, response.status_code) == (method, path, 403)
        assert response.json()["error"]["code"] == "origin_not_allowed"
    assert log.events("origin_refused")[0]["origin"] == (origin or "")
    assert (await team.get("/api/v1/sessions/current")).status_code == 200


async def test_no_answer_may_be_cached(team: AsyncClient, visitor: AsyncClient) -> None:
    for method, path, body in READS + FROM_THE_TEAM_PAGE_ONLY:
        response = await team.request(method, path, json=body)
        assert response.headers["cache-control"] == "no-store"
    assert (await visitor.get("/nowhere")).headers["cache-control"] == "no-store"


async def test_other_websites_get_no_permission_to_read_answers(team: AsyncClient) -> None:
    preflight = {"Origin": PUBLIC_URL, "Access-Control-Request-Method": "GET"}
    for response in (
        await team.options("/api/v1/enquiries", headers=preflight),
        await team.get("/api/v1/enquiries", headers={"Origin": PUBLIC_URL}),
    ):
        assert not any(name.startswith("access-control-") for name in response.headers)


async def test_service_refuses_a_disabled_member(db: AsyncSession, asha: TeamMember) -> None:
    """The rule holds even if a route should ever pass such a member on."""
    asha.is_active = False
    service = EnquiryService(db)
    with pytest.raises(PermissionDeniedError):
        await service.list_page(asha, status=None, course=None, limit=1, cursor=None)
    with pytest.raises(PermissionDeniedError):
        await service.change_status(asha, uuid4(), EnquiryStatusUpdate.model_validate(CHANGE))
    with pytest.raises(PermissionDeniedError):
        await service.search(asha, "Meera")
    with pytest.raises(PermissionDeniedError):
        await service.export(asha, status=None, course=None)


async def test_answers_never_contain_the_password_hash(team: AsyncClient) -> None:
    response = await sign_in(team)
    assert set(response.json()) == {"full_name", "email"}
