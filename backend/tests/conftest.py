"""Helpers for all tests."""

import json
import logging
from collections.abc import Iterator
from typing import Any

import pytest

from app.core.logging import JsonFormatter


class LogCollector(logging.Handler):
    """Keeps every log line exactly as the server would write it."""

    def __init__(self) -> None:
        super().__init__()
        self.lines: list[str] = []

    def emit(self, record: logging.LogRecord) -> None:
        if record.name != "httpx":  # the client of the tests, not a part of the application
            self.lines.append(JsonFormatter().format(record))

    @property
    def text(self) -> str:
        return "\n".join(self.lines)

    def events(self, name: str) -> list[dict[str, Any]]:
        return [line for line in map(json.loads, self.lines) if line["event"] == name]


@pytest.fixture
def log() -> Iterator[LogCollector]:
    """Collects at the lowest level, whatever LOG_LEVEL says in the shell of the developer."""
    collector = LogCollector()
    root = logging.getLogger()
    level = root.level
    root.addHandler(collector)
    root.setLevel(logging.DEBUG)
    yield collector
    root.setLevel(level)
    root.removeHandler(collector)
