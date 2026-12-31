"""Team accounts. Only the commands on the server use this, never the API."""

import logging
from collections.abc import Sequence
from datetime import timedelta
from typing import Annotated

from pydantic import (
    AfterValidator,
    BaseModel,
    BeforeValidator,
    EmailStr,
    Field,
    ValidationError,
)
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictError, InvalidInputError, NotFoundError
from app.core.security import hash_token, new_token
from app.core.times import utc_now
from app.models.team import TeamMember
from app.repositories.team import TeamRepository
from app.schemas.text import clean_name

logger = logging.getLogger(__name__)

LINK_LIFETIME = timedelta(hours=24)


class _NewMember(BaseModel):
    email: Annotated[EmailStr, AfterValidator(str.lower), Field(max_length=254)]
    full_name: Annotated[str, BeforeValidator(clean_name), Field(min_length=2, max_length=80)]


class MemberService:
    def __init__(self, db: AsyncSession) -> None:
        self._db = db
        self._team = TeamRepository(db)

    async def all(self) -> Sequence[TeamMember]:
        return await self._team.all()

    async def add(self, email: str, full_name: str) -> str:
        """Returns the token for the one-time link."""
        try:
            new = _NewMember(email=email, full_name=full_name)
        except ValidationError as error:
            fields = " and ".join(str(problem["loc"][0]) for problem in error.errors())
            raise InvalidInputError(f"Not valid: {fields}.") from error
        if await self._team.find_by_email(new.email):
            raise ConflictError("There is already an account with this email.")
        member = TeamMember(email=new.email, full_name=new.full_name)
        token = self._give_link(member)
        self._team.add(member)
        await self._save("member_added", member)
        return token

    async def reset_password(self, email: str) -> str:
        """Returns the token for a new link. The old password and all sessions end at once."""
        member = await self._get(email)
        if not member.is_active:
            raise ConflictError("This account is disabled. Enable it first.")
        member.password_hash = None
        token = self._give_link(member)
        await self._team.end_all_sessions(member.id)
        await self._save("password_reset", member)
        return token

    async def disable(self, email: str) -> None:
        member = await self._get(email)
        member.is_active = False
        member.setup_token_hash = None
        member.setup_expires_at = None
        await self._team.end_all_sessions(member.id)
        await self._save("member_disabled", member)

    async def enable(self, email: str) -> None:
        member = await self._get(email)
        member.is_active = True
        await self._save("member_enabled", member)

    async def unlock(self, email: str) -> None:
        member = await self._get(email)
        member.failed_sign_ins = 0
        member.locked_until = None
        await self._save("member_unlocked", member)

    async def _get(self, email: str) -> TeamMember:
        found = await self._team.find_by_email(email.strip().lower())
        member = await self._team.lock(found.id) if found else None
        if member is None:
            raise NotFoundError("There is no account with this email.")
        return member

    def _give_link(self, member: TeamMember) -> str:
        """An older link stops working."""
        token = new_token()
        member.setup_token_hash = hash_token(token)
        member.setup_expires_at = utc_now() + LINK_LIFETIME
        return token

    async def _save(self, event: str, member: TeamMember) -> None:
        await self._db.commit()
        logger.info(event, extra={"member_id": member.id})
