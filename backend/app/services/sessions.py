"""Signing in and out. From outside, every failed sign-in looks the same."""

import logging
from datetime import timedelta

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotAuthenticatedError
from app.core.security import Passwords, hash_token, new_token
from app.core.times import utc_now
from app.models.team import TeamMember, TeamSession
from app.repositories.team import TeamRepository

logger = logging.getLogger(__name__)

SESSION_LIFETIME = timedelta(hours=12)
LOCK_TIME = timedelta(minutes=15)
FAILURES_BEFORE_LOCK = 5


class SessionService:
    def __init__(self, db: AsyncSession, passwords: Passwords) -> None:
        self._db = db
        self._team = TeamRepository(db)
        self._passwords = passwords

    async def sign_in(
        self, email: str, password: str, earlier_token: str | None
    ) -> tuple[TeamMember, str]:
        """Returns the member and the token for the cookie, which replaces the earlier one."""
        member = await self._team.find_by_email(email.lower())
        checked_hash = member.password_hash if member else None
        # Gives the connection back, because the check takes long and others may be waiting.
        await self._db.commit()
        password_is_right = await self._passwords.matches(password, checked_hash)

        # Tries at the same moment are counted one after the other.
        member = await self._team.lock(member.id) if member else None
        if member is None:
            raise self._refused(None, "unknown_account")
        if member.locked_until and member.locked_until > utc_now():
            raise self._refused(member, "locked")
        if not member.is_active:
            raise self._refused(member, "disabled")
        if member.password_hash is None or member.password_hash != checked_hash:
            raise self._refused(member, "no_password")
        if not password_is_right:
            await self._count_failure(member)
            raise self._refused(member, "wrong_password")

        now = utc_now()
        token = new_token()
        member.failed_sign_ins = 0
        member.locked_until = None
        member.last_sign_in_at = now
        await self._team.delete_expired_sessions(now)
        if earlier_token:
            await self._team.end_session(hash_token(earlier_token))
        self._team.add(
            TeamSession(
                team_member_id=member.id,
                token_hash=hash_token(token),
                expires_at=now + SESSION_LIFETIME,
            )
        )
        await self._db.commit()
        logger.info("sign_in", extra={"member_id": member.id})
        return member, token

    async def current_member(self, token: str | None) -> TeamMember:
        if token and (member := await self._team.find_by_session(hash_token(token), utc_now())):
            return member
        raise NotAuthenticatedError("Please sign in.")

    async def sign_out(self, member: TeamMember, token: str) -> None:
        await self._team.end_session(hash_token(token))
        await self._db.commit()
        logger.info("sign_out", extra={"member_id": member.id})

    async def _count_failure(self, member: TeamMember) -> None:
        member.failed_sign_ins += 1
        if locked := member.failed_sign_ins >= FAILURES_BEFORE_LOCK:
            member.failed_sign_ins = 0
            member.locked_until = utc_now() + LOCK_TIME
        await self._db.commit()
        if locked:
            logger.warning("account_locked", extra={"member_id": member.id})

    def _refused(self, member: TeamMember | None, reason: str) -> NotAuthenticatedError:
        """The log names the reason. The caller learns only that it did not work."""
        logger.warning(
            "sign_in_failed", extra={"member_id": member and member.id, "reason": reason}
        )
        return NotAuthenticatedError(
            "Email and password do not match, or the account is locked. "
            "After five wrong passwords an account is locked for 15 minutes.",
            code="sign_in_failed",
        )
