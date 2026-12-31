"""What holds for every answer: format of errors, request ids, caching, health, docs."""

import asyncio
from collections.abc import AsyncIterator

import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from pydantic import PostgresDsn
from sqlalchemy import make_url, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core import database
from app.core.config import Environment, Settings
from app.factory import create_app
from tests.conftest import LogCollector
from tests.helpers import TEAM_URL, send_form, sign_in


def browser(app: FastAPI) -> AsyncClient:
    return AsyncClient(
        transport=ASGITransport(app), base_url=TEAM_URL, headers={"Origin": TEAM_URL}
    )


@pytest.fixture
def app_without_database(settings: Settings) -> FastAPI:
    # Nothing listens on port 1.
    address = PostgresDsn("postgresql+asyncpg://app:app@127.0.0.1:1/app_test")
    return create_app(settings.model_copy(update={"database_url": address}))


@pytest.mark.parametrize("path", ["/health", "/ready"])
async def test_health_answers_get_and_head(visitor: AsyncClient, path: str) -> None:
    assert (await visitor.get(path)).json() == {"status": "ok"}
    assert (await visitor.head(path)).status_code == 200


async def test_ready_says_when_the_database_is_down(app_without_database: FastAPI) -> None:
    async with browser(app_without_database) as client:
        assert (await client.get("/health")).status_code == 200
        response = await client.get("/ready")
    assert response.status_code == 503
    assert response.json()["error"]["code"] == "service_unavailable"


async def test_ready_says_when_a_migration_was_forgotten(
    visitor: AsyncClient, db: AsyncSession
) -> None:
    await db.execute(text("ALTER TABLE enquiries RENAME COLUMN utm_term TO utm_old"))
    await db.commit()
    try:
        response = await visitor.get("/ready")
    finally:
        await db.execute(text("ALTER TABLE enquiries RENAME COLUMN utm_old TO utm_term"))
        await db.commit()
    assert response.status_code == 500, "waiting would not help"
    assert (await visitor.get("/ready")).status_code == 200


@pytest.fixture
async def line_to_the_database(
    settings: Settings,
) -> AsyncIterator[tuple[PostgresDsn, asyncio.Event]]:
    """Passes everything on until the event is set. Then it keeps silent, but stays open."""
    url = make_url(str(settings.database_url))
    silent = asyncio.Event()

    async def pass_on(source: asyncio.StreamReader, target: asyncio.StreamWriter) -> None:
        while data := await source.read(65536):
            if not silent.is_set():
                target.write(data)
                await target.drain()
        target.close()

    async def connect(reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
        there, back = await asyncio.open_connection(url.host, url.port)
        await asyncio.gather(pass_on(reader, back), pass_on(there, writer))

    server = await asyncio.start_server(connect, "127.0.0.1")
    port = server.sockets[0].getsockname()[1]
    address = url.set(host="127.0.0.1", port=port).render_as_string(hide_password=False)
    yield PostgresDsn(address), silent
    server.close()


async def test_silent_database_gets_an_answer_for_the_visitor(
    settings: Settings,
    line_to_the_database: tuple[PostgresDsn, asyncio.Event],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """A stalled disk or a dead connection: the limit inside the database does not help then."""
    monkeypatch.setattr(database, "STATEMENT_SECONDS", 1)
    address, silent = line_to_the_database
    app = create_app(settings.model_copy(update={"database_url": address}))
    async with app.router.lifespan_context(app), browser(app) as client:
        assert (await client.get("/ready")).status_code == 200
        silent.set()
        async with asyncio.timeout(10):
            assert (await client.get("/ready")).status_code == 503
        silent.clear()
        assert (await client.get("/ready")).status_code == 200


async def test_nothing_submitted_is_logged_when_the_database_is_down(
    app_without_database: FastAPI, log: LogCollector
) -> None:
    async with browser(app_without_database) as client:
        responses = [await send_form(client), await sign_in(client, password="not for the log")]
    assert [response.status_code for response in responses] == [503, 503]
    assert [event["error_class"] for event in log.events("database_error")]
    for personal in ("Meera", "meera@", "12345", "asha@", "not for the log"):
        assert personal not in log.text


async def test_unexpected_error_is_answered_and_logged_without_its_text(
    settings: Settings, log: LogCollector
) -> None:
    app = create_app(settings)

    @app.get("/broken/{word}")
    async def broken(word: str) -> None:
        raise RuntimeError(f"could not handle {word}")

    async with browser(app) as client:
        response = await client.get("/broken/meera@example.com")
    assert response.status_code == 500
    assert response.json() == {
        "error": {
            "code": "internal_error",
            "message": "Something went wrong on our side.",
            "details": {},
        },
        "request_id": response.headers["x-request-id"],
    }
    [event] = log.events("unhandled_error")
    assert event["error_class"] == "RuntimeError"
    assert event["request_id"] == response.headers["x-request-id"]
    assert any("broken" in frame for frame in event["trace"])
    assert log.events("request")[0]["route"] == "broken"
    assert "meera" not in log.text


async def test_unknown_address_and_method_use_the_error_format(
    visitor: AsyncClient, log: LogCollector
) -> None:
    missing = await visitor.get("/api/v1/meera@example.com")
    assert (missing.status_code, missing.json()["error"]["code"]) == (404, "not_found")
    wrong_method = await visitor.put("/api/v1/enquiries")
    assert wrong_method.status_code == 405
    assert wrong_method.json()["error"]["code"] == "method_not_allowed"
    assert "meera" not in log.text


async def test_request_id_is_taken_from_nginx_only_when_it_looks_like_one(
    visitor: AsyncClient,
) -> None:
    good = await visitor.get("/health", headers={"X-Request-ID": "0123456789abcdef"})
    assert good.headers["x-request-id"] == "0123456789abcdef"
    bad = await visitor.get("/health", headers={"X-Request-ID": 'x"} injected'})
    assert len(bad.headers["x-request-id"]) == 32


async def test_docs_are_off_in_production(settings: Settings, visitor: AsyncClient) -> None:
    assert (await visitor.get("/docs")).status_code == 200
    assert (await visitor.get("/openapi.json")).status_code == 200
    production = settings.model_copy(update={"environment": Environment.PRODUCTION})
    async with browser(create_app(production)) as client:
        assert (await client.get("/docs")).status_code == 404
        assert (await client.get("/openapi.json")).status_code == 404
