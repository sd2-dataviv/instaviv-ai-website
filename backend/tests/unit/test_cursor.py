"""The marker for the next page."""

import base64
from datetime import UTC, datetime
from uuid import uuid4

import pytest

from app.core.exceptions import InvalidInputError
from app.schemas.cursor import Cursor


def test_marker_survives_the_round_trip_exactly() -> None:
    cursor = Cursor(datetime(2026, 12, 30, 1, 2, 3, 456789, tzinfo=UTC), uuid4())
    text = cursor.encode()
    assert Cursor.decode(text) == cursor
    assert text.isascii()
    assert "=" not in text


@pytest.mark.parametrize(
    "content",
    [
        "",
        "tomorrow",
        "2026-12-30T00:00:00+00:00",
        "2026-12-30T00:00:00+00:00 1",
        f"2026-12-30T00:00:00 {uuid4()}",
        f"0001-01-01T00:00:00+14:00 {uuid4()}",
    ],
)
def test_made_up_markers_are_refused(content: str) -> None:
    with pytest.raises(InvalidInputError):
        Cursor.decode(base64.urlsafe_b64encode(content.encode()).decode())


@pytest.mark.parametrize("text", ["%", "नमस्ते", "a", "_w"])
def test_unreadable_markers_are_refused(text: str) -> None:
    with pytest.raises(InvalidInputError):
        Cursor.decode(text)
