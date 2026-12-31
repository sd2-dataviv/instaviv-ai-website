"""Queries on team members and their sessions."""

from collections.abc import Sequence
from datetime import datetime
from uuid import UUID

from sqlalchemy import Select, delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.team import TeamMember, TeamSession


class TeamRepository:
    def __init__(self, db: AsyncSession) -> None:
        self._db = db

    def add(self, row: TeamMember | TeamSession) -> None:
        self._db.add(row)

    async def find_by_email(self, email: str) -> TeamMember | None:
        return await self._one(select(TeamMember).where(TeamMember.email == email))

    async def find_by_setup_token(self, token_hash: str) -> TeamMember | None:
        return await self._one(select(TeamMember).where(TeamMember.setup_token_hash == token_hash))

    async def find_by_session(self, token_hash: str, now: datetime) -> TeamMember | None:
        """The member who is signed in with this token, if the session and the account are valid."""
        query = (
            select(TeamMember)
            .join(TeamSession, TeamSession.team_member_id == TeamMember.id)
            .where(TeamSession.token_hash == token_hash, TeamSession.expires_at > now)
            .where(TeamMember.is_active)
        )
        return await self._one(query)

    async def lock(self, member_id: UUID) -> TeamMember | None:
        """Reads the row again and keeps others from changing it until the transaction ends."""
        query = select(TeamMember).where(TeamMember.id == member_id).with_for_update()
        return await self._one(query.execution_options(populate_existing=True))

    async def all(self) -> Sequence[TeamMember]:
        return (await self._db.scalars(select(TeamMember).order_by(TeamMember.email))).all()

    async def end_session(self, token_hash: str) -> None:
        await self._db.execute(delete(TeamSession).where(TeamSession.token_hash == token_hash))

    async def end_all_sessions(self, member_id: UUID) -> None:
        await self._db.execute(delete(TeamSession).where(TeamSession.team_member_id == member_id))

    async def delete_expired_sessions(self, now: datetime) -> None:
        await self._db.execute(delete(TeamSession).where(TeamSession.expires_at <= now))

    async def _one(self, query: Select[TeamMember]) -> TeamMember | None:
        return (await self._db.scalars(query)).one_or_none()
