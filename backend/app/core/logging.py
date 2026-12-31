"""One JSON object per line. Personal data never goes into a log line: events carry ids only."""

import json
import logging
import sys
import traceback
from contextvars import ContextVar
from datetime import UTC, datetime
from typing import Any, TextIO

request_id: ContextVar[str | None] = ContextVar("request_id", default=None)

# The last one is uvicorn's own copy of the message, with colours for a terminal.
_not_extra = frozenset(vars(logging.makeLogRecord({}))) | {"message", "asctime", "color_message"}


def describe_database_error(error: BaseException) -> dict[str, str | None]:
    """What may be logged about a failed statement. Its text can quote the submitted values."""
    driver_error = getattr(error, "driver_exception", error)
    return {
        "error_class": type(driver_error).__name__,
        "sqlstate": getattr(driver_error, "sqlstate", None),
        "constraint": getattr(driver_error, "constraint_name", None),
    }


def _describe_error(error: BaseException) -> dict[str, Any]:
    """The kind of error and its place in the code, without its text, for the same reason."""
    frames = traceback.extract_tb(error.__traceback__)
    return {
        **describe_database_error(error),
        "trace": [f"{frame.filename}:{frame.lineno} {frame.name}" for frame in frames],
    }


class JsonFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        line: dict[str, Any] = {
            "time": datetime.fromtimestamp(record.created, UTC).isoformat(timespec="milliseconds"),
            "level": record.levelname,
            "logger": record.name,
            "event": record.getMessage(),
            "request_id": request_id.get(),
        }
        line |= {name: value for name, value in vars(record).items() if name not in _not_extra}
        if record.exc_info and record.exc_info[1]:
            line |= _describe_error(record.exc_info[1])
        return json.dumps(line, default=str)


def configure_logging(level: str, stream: TextIO | None = None) -> None:
    handler = logging.StreamHandler(stream or sys.stdout)
    handler.setFormatter(JsonFormatter())
    root = logging.getLogger()
    for old in [h for h in root.handlers if isinstance(h.formatter, JsonFormatter)]:
        root.removeHandler(old)
    root.addHandler(handler)
    root.setLevel(level)
    for name in ("uvicorn", "uvicorn.error", "uvicorn.access"):
        logger = logging.getLogger(name)
        logger.handlers.clear()
        logger.propagate = True
    # The middleware writes one line per request, without the query string.
    logging.getLogger("uvicorn.access").disabled = True
