"""Rules for enquiries: visitors create them, signed-in team members work with them."""

import logging
from collections.abc import Sequence
from dataclasses import dataclass
from uuid import UUID, uuid4

from sqlalchemy import func
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictError, NotFoundError, PermissionDeniedError
from app.core.times import utc_now
from app.models.enquiry import Enquiry
from app.models.enums import Course, EnquiryStatus
from app.models.team import TeamMember
from app.repositories.enquiries import EnquiryRepository
from app.schemas.cursor import Cursor
from app.schemas.enquiry import (
    EnquiryCreate,
    EnquiryRead,
    EnquiryReceipt,
    EnquiryStatusUpdate,
    StatusChange,
)
from app.services.enquiry_csv import csv_file, csv_row

logger = logging.getLogger(__name__)

SEARCH_LIMIT = 50

# What the visitor typed or chose. The rest may differ when the same enquiry is sent again.
_visitor_fields = ("name", "email", "phone", "course", "preferred_language")


@dataclass(frozen=True)
class EnquiryPage:
    items: Sequence[Enquiry]
    next_cursor: str | None
    new_count: int


def _require_active(member: TeamMember) -> None:
    """Every method for the team starts with this, so no route can forget it."""
    if not member.is_active:
        raise PermissionDeniedError("This account is disabled.")


class EnquiryService:
    def __init__(self, db: AsyncSession) -> None:
        self._db = db
        self._enquiries = EnquiryRepository(db)

    async def submit(self, data: EnquiryCreate, idempotency_key: UUID) -> EnquiryReceipt:
        """Stores an enquiry once, however often the browser sends it with the same key."""
        if data.website:
            logger.info("enquiry_trap")
            return EnquiryReceipt(id=uuid4(), course=data.course, received_at=utc_now())

        values = data.model_dump(exclude={"consent", "page", "website"})
        values |= {
            "idempotency_key": idempotency_key,
            "consented_at": func.now(),
            "page_url": data.page,
        }
        enquiry = await self._enquiries.add_if_new(values)
        if enquiry:
            await self._db.commit()
            logger.info(
                "enquiry_stored", extra={"enquiry_id": enquiry.id, "course": enquiry.course}
            )
        else:
            enquiry = await self._enquiries.get_by_key(idempotency_key)
            if any(getattr(enquiry, field) != getattr(data, field) for field in _visitor_fields):
                raise ConflictError(
                    "This key was already used for a different enquiry.",
                    code="idempotency_key_reused",
                )
        return EnquiryReceipt(id=enquiry.id, course=enquiry.course, received_at=enquiry.created_at)

    async def list_page(
        self,
        member: TeamMember,
        *,
        status: EnquiryStatus | None,
        course: Course | None,
        limit: int,
        cursor: str | None,
    ) -> EnquiryPage:
        _require_active(member)
        after = Cursor.decode(cursor) if cursor else None
        # One more than asked for shows whether there is a next page.
        found = await self._enquiries.page(
            status=status, course=course, after=after, limit=limit + 1
        )
        items = found[:limit]
        last = items[-1] if len(found) > limit else None
        return EnquiryPage(
            items=items,
            next_cursor=Cursor(last.created_at, last.id).encode() if last else None,
            new_count=await self._enquiries.count_new(),
        )

    async def search(self, member: TeamMember, text: str) -> Sequence[Enquiry]:
        _require_active(member)
        return await self._enquiries.search(text, SEARCH_LIMIT)

    async def change_status(
        self, member: TeamMember, enquiry_id: UUID, change: EnquiryStatusUpdate
    ) -> Enquiry:
        """Refuses the change when a colleague was faster, so that nobody overwrites them."""
        _require_active(member)
        enquiry = await self._enquiries.lock(enquiry_id)
        if enquiry is None:
            raise NotFoundError("This enquiry does not exist.")

        already_done = enquiry.status == change.status and (
            change.status == change.expected_status or enquiry.status_changed_by_id == member.id
        )
        if already_done:
            return enquiry
        if enquiry.status != change.expected_status:
            raise ConflictError(
                "Someone else changed the status in the meantime.",
                code="status_changed",
                details=StatusChange.model_validate(enquiry).model_dump(mode="json"),
            )

        previous = enquiry.status
        enquiry.status = change.status
        enquiry.status_changed_at = utc_now()
        enquiry.status_changed_by = member
        await self._db.commit()
        logger.info(
            "enquiry_status_changed",
            extra={
                "member_id": member.id,
                "enquiry_id": enquiry.id,
                "from_status": previous,
                "to_status": enquiry.status,
            },
        )
        return enquiry

    async def export(
        self, member: TeamMember, *, status: EnquiryStatus | None, course: Course | None
    ) -> bytes:
        """Builds the whole file first: half a file would look like a complete one."""
        _require_active(member)
        rows = [
            csv_row(EnquiryRead.model_validate(enquiry))
            async for enquiry in self._enquiries.each(status=status, course=course)
        ]
        logger.info("enquiries_exported", extra={"member_id": member.id, "count": len(rows)})
        return csv_file(rows)
