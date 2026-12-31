"""Deleting enquiries. Only the commands on the server use this, never the API."""

import logging
import re
from collections.abc import Collection, Sequence
from datetime import timedelta
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import InvalidInputError
from app.core.times import utc_now
from app.models.enquiry import Enquiry
from app.repositories.enquiries import EnquiryRepository
from app.schemas.text import clean_line

logger = logging.getLogger(__name__)


class RemovalService:
    def __init__(self, db: AsyncSession) -> None:
        self._db = db
        self._enquiries = EnquiryRepository(db)

    async def find(self, contact: str) -> Sequence[Enquiry]:
        """Only by the complete email or phone number, so that nobody else's enquiry is deleted."""
        contact = str(clean_line(contact))
        if "@" in contact:
            return await self._enquiries.find_by_email(contact)
        digits = re.sub(r"[^0-9]", "", contact)
        if len(digits) < 10:
            raise InvalidInputError("Please give the full email address or phone number.")
        return await self._enquiries.find_by_phone(digits)

    async def find_related(self, enquiries: Collection[Enquiry]) -> Sequence[Enquiry]:
        """Others that are probably from the same person, for the operator to decide."""
        return await self._enquiries.find_related(enquiries)

    async def find_by_ids(self, ids: Collection[UUID]) -> Sequence[Enquiry]:
        return await self._enquiries.find_by_ids(ids)

    async def delete(self, ids: Collection[UUID]) -> int:
        deleted = await self._enquiries.delete(ids)
        await self._db.commit()
        # The ids are needed to repeat the deletion after a backup was restored.
        for enquiry_id in deleted:
            logger.info("enquiry_deleted", extra={"enquiry_id": enquiry_id})
        return len(deleted)

    async def purge(self, retention_days: int) -> int:
        oldest = utc_now() - timedelta(days=retention_days)
        deleted = await self._enquiries.delete_older_than(oldest)
        await self._db.commit()
        logger.info("enquiries_purged", extra={"count": len(deleted)})
        return len(deleted)
