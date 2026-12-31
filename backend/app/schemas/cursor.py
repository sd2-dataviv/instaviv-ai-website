"""The place in a list where the next page starts, as a text that callers pass back unread."""

import base64
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Self
from uuid import UUID

from app.core.exceptions import InvalidInputError


@dataclass(frozen=True)
class Cursor:
    created_at: datetime
    id: UUID

    def encode(self) -> str:
        text = f"{self.created_at.isoformat()} {self.id}"
        return base64.urlsafe_b64encode(text.encode()).decode().rstrip("=")

    @classmethod
    def decode(cls, value: str) -> Self:
        try:
            text = base64.urlsafe_b64decode(value + "=" * (-len(value) % 4)).decode()
            created_at, _, enquiry_id = text.partition(" ")
            moment = datetime.fromisoformat(created_at)
            if moment.tzinfo is None:
                raise ValueError("no time zone")
            return cls(moment.astimezone(UTC), UUID(enquiry_id))
        except (ValueError, OverflowError) as error:
            raise InvalidInputError(
                "The request is not valid.", details=[{"field": "cursor", "code": "invalid"}]
            ) from error
