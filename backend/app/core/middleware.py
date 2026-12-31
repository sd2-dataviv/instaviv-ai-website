"""Gives every request an id, writes one log line for it and answers when something breaks."""

import logging
import re
import time
from uuid import uuid4

from starlette.datastructures import Headers, MutableHeaders
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.core.error_handlers import error_response
from app.core.logging import request_id

logger = logging.getLogger(__name__)

_acceptable_id = re.compile(r"[A-Za-z0-9-]{8,64}")
_health_checks = {"health", "ready"}


class RequestContextMiddleware:
    def __init__(self, app: ASGIApp) -> None:
        self._app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self._app(scope, receive, send)
            return

        given = Headers(scope=scope).get("x-request-id", "")
        own_id = given if _acceptable_id.fullmatch(given) else uuid4().hex
        token = request_id.set(own_id)
        started = time.perf_counter()
        status: int | None = None

        async def send_with_headers(message: Message) -> None:
            nonlocal status
            if message["type"] == "http.response.start":
                status = message["status"]
                headers = MutableHeaders(scope=message)
                headers["X-Request-ID"] = own_id
                headers["Cache-Control"] = "no-store"
            await send(message)

        try:
            await self._app(scope, receive, send_with_headers)
        except Exception:
            # Ends here, because the server would log its text, which can contain contact details.
            logger.exception("unhandled_error")
            if status is None:
                answer = error_response(500, "internal_error", "Something went wrong on our side.")
                await answer(scope, receive, send_with_headers)
        finally:
            _log_request(scope, status, time.perf_counter() - started)
            request_id.reset(token)


def _log_request(scope: Scope, status: int | None, seconds: float) -> None:
    # The name of the route instead of the address, which a caller can fill with anything.
    route = getattr(scope.get("route"), "name", None)
    logger.log(
        logging.DEBUG if route in _health_checks else logging.INFO,
        "request",
        extra={
            "method": scope["method"],
            "route": route,
            "status": status,
            "duration_ms": round(seconds * 1000),
        },
    )
