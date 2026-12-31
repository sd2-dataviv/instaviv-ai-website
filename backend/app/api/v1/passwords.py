"""Choosing a password through a one-time link."""

from fastapi import APIRouter, Response

from app.api.errors import errors
from app.api.session_cookie import delete_session_cookie
from app.core.deps import EarlierSession, PasswordLinks, TeamOriginOnly
from app.schemas.team import PasswordChoice

router = APIRouter(prefix="/passwords", tags=["team"])


@router.post(
    "",
    status_code=204,
    summary="Choose a password with a one-time link",
    description="The token is the part of the link after `#`. Ends all sessions of the member, and "
    "signs out whoever is signed in in this browser.",
    dependencies=[TeamOriginOnly],
    responses=errors(400, 403, 422, 429),
)
async def choose_password(
    data: PasswordChoice, links: PasswordLinks, earlier: EarlierSession, response: Response
) -> None:
    # A colleague may still be signed in here. "Go to sign-in" would open the list under that name.
    await links.choose(data.token.get_secret_value(), data.password.get_secret_value(), earlier)
    delete_session_cookie(response)
