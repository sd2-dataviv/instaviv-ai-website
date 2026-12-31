"""What the routes ask FastAPI for."""

import logging
from collections.abc import AsyncIterator
from typing import Annotated

from fastapi import Depends, Request, Security
from fastapi.security import APIKeyCookie
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.core.database import SessionFactory
from app.core.exceptions import PermissionDeniedError
from app.core.security import Passwords
from app.models.team import TeamMember
from app.services.enquiries import EnquiryService
from app.services.passwords import PasswordService
from app.services.sessions import SessionService

logger = logging.getLogger(__name__)

# Browsers accept this prefix only for a secure cookie that belongs to exactly this host.
SESSION_COOKIE = "__Host-team_session"

_session_cookie = APIKeyCookie(
    name=SESSION_COOKIE,
    scheme_name="TeamSession",
    description="Set by `POST /api/v1/sessions`.",
    auto_error=False,
)


def get_earlier_session(request: Request) -> str | None:
    """What whoever used this browser before has left behind. It is ended, never used.

    Read by hand: the API description would otherwise say that signing in needs this cookie.
    """
    return request.cookies.get(SESSION_COOKIE)


def get_settings(request: Request) -> Settings:
    settings: Settings = request.app.state.settings
    return settings


def get_passwords(request: Request) -> Passwords:
    passwords: Passwords = request.app.state.passwords
    return passwords


async def get_db(request: Request) -> AsyncIterator[AsyncSession]:
    sessions: SessionFactory = request.app.state.sessions
    async with sessions() as db:
        yield db


# "function" gives the connection back before the answer travels to the caller.
Database = Annotated[AsyncSession, Depends(get_db, scope="function")]
SessionToken = Annotated[str | None, Security(_session_cookie)]
EarlierSession = Annotated[str | None, Depends(get_earlier_session)]


def get_enquiry_service(db: Database) -> EnquiryService:
    return EnquiryService(db)


def get_session_service(
    db: Database, passwords: Annotated[Passwords, Depends(get_passwords)]
) -> SessionService:
    return SessionService(db, passwords)


def get_password_service(
    db: Database, passwords: Annotated[Passwords, Depends(get_passwords)]
) -> PasswordService:
    return PasswordService(db, passwords)


Enquiries = Annotated[EnquiryService, Depends(get_enquiry_service)]
Sessions = Annotated[SessionService, Depends(get_session_service)]
PasswordLinks = Annotated[PasswordService, Depends(get_password_service)]


async def get_current_member(token: SessionToken, sessions: Sessions) -> TeamMember:
    return await sessions.current_member(token)


CurrentMember = Annotated[TeamMember, Depends(get_current_member)]


async def require_team_origin(
    request: Request, settings: Annotated[Settings, Depends(get_settings)]
) -> None:
    """Refuses what another site, including our public one, sends with a member's cookie."""
    origin = request.headers.get("origin", "")
    if origin != settings.team_url:
        logger.warning("origin_refused", extra={"origin": origin[:200]})
        raise PermissionDeniedError(
            "This request has to come from the team page.", code="origin_not_allowed"
        )


TeamOriginOnly = Depends(require_team_origin)
