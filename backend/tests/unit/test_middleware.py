"""An error after the answer has started: too late for an error message, but not for the log."""

from starlette.types import Message, Receive, Scope, Send

from app.core.middleware import RequestContextMiddleware
from tests.conftest import LogCollector


async def breaks_halfway(scope: Scope, receive: Receive, send: Send) -> None:
    await send({"type": "http.response.start", "status": 200, "headers": []})
    raise RuntimeError("meera@example.com")


async def test_error_after_the_start_is_only_logged(log: LogCollector) -> None:
    sent: list[Message] = []

    async def send(message: Message) -> None:
        sent.append(message)

    async def receive() -> Message:
        return {"type": "http.disconnect"}

    scope = {"type": "http", "method": "GET", "path": "/", "headers": []}
    await RequestContextMiddleware(breaks_halfway)(scope, receive, send)
    assert [message["type"] for message in sent] == ["http.response.start"]
    assert len(log.events("unhandled_error")) == 1
    assert "meera" not in log.text
