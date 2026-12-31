"""Indian time, for people. Everything is stored and sent in UTC."""

from datetime import UTC, datetime, timedelta, timezone

# A fixed offset is enough, because India does not change its clocks.
INDIA = timezone(timedelta(hours=5, minutes=30))


def utc_now() -> datetime:
    return datetime.now(UTC)


def in_india(moment: datetime) -> str:
    return moment.astimezone(INDIA).strftime("%Y-%m-%d %H:%M")
