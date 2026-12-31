"""Signing in and out of the team page."""

from fastapi import APIRouter, Response

from app.api.errors import error, errors
from app.api.session_cookie import delete_session_cookie, set_session_cookie
from app.core.deps import (
    CurrentMember,
    EarlierSession,
    Sessions,
    SessionToken,
    TeamOriginOnly,
)
from app.schemas.team import SignIn, TeamMemberRead

router = APIRouter(prefix="/sessions", tags=["team"])


@router.post(
    "",
    summary="Sign in",
    description="Sets the session cookie. Ends the session that this browser had before.",
    dependencies=[TeamOriginOnly],
    responses=errors(403, 422, 429) | {401: error("Not signed in. The answer never tells why")},
)
async def sign_in(
    data: SignIn, sessions: Sessions, earlier: EarlierSession, response: Response
) -> TeamMemberRead:
    password = data.password.get_secret_value()
    member, token = await sessions.sign_in(data.email, password, earlier)
    set_session_cookie(response, token)
    return TeamMemberRead.model_validate(member)


@router.get("/current", summary="Who is signed in", responses=errors(401))
async def get_current_session(member: CurrentMember) -> TeamMemberRead:
    return TeamMemberRead.model_validate(member)


@router.delete(
    "/current",
    status_code=204,
    summary="Sign out",
    dependencies=[TeamOriginOnly],
    responses=errors(401, 403),
)
async def sign_out(
    member: CurrentMember, token: SessionToken, sessions: Sessions, response: Response
) -> None:
    await sessions.sign_out(member, token or "")
    delete_session_cookie(response)
