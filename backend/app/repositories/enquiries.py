"""Queries on enquiries."""

import re
from collections.abc import AsyncIterator, Collection, Mapping, Sequence
from datetime import datetime
from typing import Any
from uuid import UUID

from sqlalchemy import ColumnElement, Select, delete, func, or_, select, tuple_
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload, selectinload

from app.models.enquiry import Enquiry
from app.models.enums import Course, EnquiryStatus
from app.models.team import TeamMember
from app.schemas.cursor import Cursor
from app.schemas.text import JOINERS

_newest_first = (Enquiry.created_at.desc(), Enquiry.id.desc())


def _listed(status: EnquiryStatus | None, course: Course | None) -> Select[Enquiry]:
    # Of the colleague only the name: nobody needs a password hash to read the list.
    who = joinedload(Enquiry.status_changed_by).load_only(TeamMember.full_name)
    query = select(Enquiry).options(who).order_by(*_newest_first)
    if status:
        query = query.where(Enquiry.status == status)
    if course:
        query = query.where(Enquiry.course == course)
    return query


def _has_phone(digits: str) -> ColumnElement[bool]:
    """A complete number counts by its last ten digits, so +91, 91 and 0 in front do not matter."""
    if len(digits) >= 10:
        return func.right(Enquiry.phone, 10) == digits[-10:]
    return Enquiry.phone.contains(digits, autoescape=True)


class EnquiryRepository:
    def __init__(self, db: AsyncSession) -> None:
        self._db = db

    async def add_if_new(self, values: Mapping[str, Any]) -> Enquiry | None:
        """Returns None when the key is taken. Waits for a request that is storing the same key."""
        statement = (
            insert(Enquiry)
            .values(**values)
            .on_conflict_do_nothing(index_elements=[Enquiry.idempotency_key])
            .returning(Enquiry)
        )
        return (await self._db.scalars(statement)).one_or_none()

    async def get_by_key(self, idempotency_key: UUID) -> Enquiry:
        query = select(Enquiry).where(Enquiry.idempotency_key == idempotency_key)
        return (await self._db.scalars(query)).one()

    async def lock(self, enquiry_id: UUID) -> Enquiry | None:
        """Nobody else can change the row until the transaction ends.

        The member comes with a second query. In a joined one, PostgreSQL waits for a colleague's
        change and returns the new status, but with the member from before it.
        """
        query = (
            select(Enquiry)
            .options(selectinload(Enquiry.status_changed_by))
            .where(Enquiry.id == enquiry_id)
            .with_for_update()
        )
        return (await self._db.scalars(query)).one_or_none()

    async def page(
        self,
        *,
        status: EnquiryStatus | None,
        course: Course | None,
        after: Cursor | None,
        limit: int,
    ) -> Sequence[Enquiry]:
        query = _listed(status, course).limit(limit)
        if after:
            position = tuple_(Enquiry.created_at, Enquiry.id)
            query = query.where(position < (after.created_at, after.id))
        return (await self._db.scalars(query)).all()

    async def each(
        self, *, status: EnquiryStatus | None, course: Course | None
    ) -> AsyncIterator[Enquiry]:
        """All matches, read in portions so that a long list does not fill the memory."""
        query = _listed(status, course).execution_options(yield_per=500)
        async for enquiry in await self._db.stream_scalars(query):
            yield enquiry

    async def count_new(self) -> int:
        query = select(func.count()).where(Enquiry.status == EnquiryStatus.NEW)
        return (await self._db.scalars(query)).one()

    async def search(self, text: str, limit: int) -> Sequence[Enquiry]:
        """Finds a person by a part of the name or email, or by a phone number.

        Both forms of the apostrophe match, and Hindi with or without its invisible joiners.
        """
        name = func.translate(Enquiry.name, f"\u2019{JOINERS}", "'")
        matches = [
            name.icontains(text.replace("\u2019", "'"), autoescape=True),
            Enquiry.email.contains(text.lower(), autoescape=True),
        ]
        if re.fullmatch(r"[+0-9 ().-]+", text) and (digits := re.sub(r"[^0-9]", "", text)):
            matches.append(_has_phone(digits))
        query = _listed(None, None).where(or_(*matches)).limit(limit)
        return (await self._db.scalars(query)).all()

    async def find_by_email(self, email: str) -> Sequence[Enquiry]:
        query = _listed(None, None).where(Enquiry.email == email.lower())
        return (await self._db.scalars(query)).all()

    async def find_by_phone(self, digits: str) -> Sequence[Enquiry]:
        return (await self._db.scalars(_listed(None, None).where(_has_phone(digits)))).all()

    async def find_related(self, enquiries: Collection[Enquiry]) -> Sequence[Enquiry]:
        """Others with the same email or phone number."""
        emails = {enquiry.email for enquiry in enquiries}
        phones = {enquiry.phone[-10:] for enquiry in enquiries}
        query = _listed(None, None).where(
            or_(Enquiry.email.in_(emails), func.right(Enquiry.phone, 10).in_(phones)),
            Enquiry.id.not_in([enquiry.id for enquiry in enquiries]),
        )
        return (await self._db.scalars(query)).all()

    async def find_by_ids(self, ids: Collection[UUID]) -> Sequence[Enquiry]:
        return (await self._db.scalars(_listed(None, None).where(Enquiry.id.in_(ids)))).all()

    async def delete(self, ids: Collection[UUID]) -> Sequence[UUID]:
        return await self._delete_where(Enquiry.id.in_(ids))

    async def delete_older_than(self, moment: datetime) -> Sequence[UUID]:
        return await self._delete_where(Enquiry.created_at < moment)

    async def _delete_where(self, condition: ColumnElement[bool]) -> Sequence[UUID]:
        statement = delete(Enquiry).where(condition).returning(Enquiry.id)
        return (await self._db.scalars(statement)).all()
