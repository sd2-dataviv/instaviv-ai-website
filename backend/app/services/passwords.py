"""Choosing a password through a one-time link."""

import logging

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import InvalidInputError, InvalidLinkError
from app.core.security import Passwords, hash_token, is_easy_to_guess
from app.core.times import utc_now
from app.models.team import TeamMember
from app.repositories.team import TeamRepository

logger = logging.getLogger(__name__)


class PasswordService:
    def __init__(self, db: AsyncSession, passwords: Passwords) -> None:
        self._db = db
        self._team = TeamRepository(db)
        self._passwords = passwords

    async def choose(self, token: str, password: str, earlier_session: str | None) -> None:
        """Works once. Ends all sessions of the member, in case someone else is using one,
        and the session that this browser had before, whoever it belongs to."""
        token_hash = hash_token(token)
        member = self._checked(await self._team.find_by_setup_token(token_hash), token_hash)
        if is_easy_to_guess(password, member.full_name, member.email):
            problem = {"field": "password", "code": "easy_to_guess"}
            raise InvalidInputError("This password is easy to guess.", details=[problem])
        # Gives the connection back, because making the hash takes long.
        await self._db.commit()
        password_hash = await self._passwords.hash(password)

        # Checked again under a lock, so that a link used twice at the same moment works once.
        member = self._checked(await self._team.lock(member.id), token_hash)
        member.password_hash = password_hash
        member.setup_token_hash = None
        member.setup_expires_at = None
        member.failed_sign_ins = 0
        member.locked_until = None
        await self._team.end_all_sessions(member.id)
        if earlier_session:
            await self._team.end_session(hash_token(earlier_session))
        await self._db.commit()
        logger.info("password_set", extra={"member_id": member.id})

    def _checked(self, member: TeamMember | None, token_hash: str) -> TeamMember:
        usable = (
            member is not None
            and member.is_active
            and member.setup_token_hash == token_hash
            and member.setup_expires_at is not None
            and member.setup_expires_at > utc_now()
        )
        if member is None or not usable:
            logger.warning("password_link_refused", extra={"member_id": member and member.id})
            raise InvalidLinkError("This link does not work any more. Please ask for a new one.")
        return member
