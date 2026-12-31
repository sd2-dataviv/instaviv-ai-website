"""A real PostgreSQL database, created and migrated by the run and emptied before each test."""

import asyncio
import io
import os
from collections.abc import AsyncIterator, Iterator
from pathlib import Path

import asyncpg  # type: ignore[import-untyped]  # the package has no type information
import pytest
from alembic import command
from alembic.config import Config
from argon2 import PasswordHasher
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from pydantic import PostgresDsn
from sqlalchemy import URL, make_url, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Environment, Settings
from app.core.security import Passwords
from app.factory import create_app
from app.models import TeamMember
from tests.helpers import PUBLIC_URL, TEAM_URL, add_member, sign_in

# Not "localhost": Windows tries IPv6 first and loses two seconds with every connection.
LOCAL_DATABASE = "postgresql+asyncpg://app:app@127.0.0.1:15432/app_test"


def pytest_collection_modifyitems(items: list[pytest.Item]) -> None:
    for item in items:
        if Path(__file__).parent in item.path.parents:
            item.add_marker(pytest.mark.integration)


async def create_if_missing(url: URL) -> None:
    connection = await asyncpg.connect(
        host=url.host, port=url.port, user=url.username, password=url.password, database="postgres"
    )
    query = "SELECT 1 FROM pg_database WHERE datname = $1"
    if not await connection.fetchval(query, url.database):
        await connection.execute(f'CREATE DATABASE "{url.database}"')
    await connection.close()


@pytest.fixture(scope="session")
def database_url() -> str:
    address = os.environ.get("TEST_DATABASE_URL", LOCAL_DATABASE)
    url = make_url(address)
    if not (url.database or "").endswith("_test"):
        pytest.exit("The name of the test database must end in _test, because tests empty it.")
    asyncio.run(create_if_missing(url))
    return address


@pytest.fixture(scope="session")
def alembic_config(database_url: str) -> Iterator[Config]:
    with pytest.MonkeyPatch.context() as patch:
        patch.setenv("ENVIRONMENT", "test")
        patch.setenv("DATABASE_URL", database_url)
        patch.setenv("TEAM_URL", TEAM_URL)
        config = Config(Path(__file__).parents[2] / "alembic.ini", stdout=io.StringIO())
        command.upgrade(config, "head")
        yield config


@pytest.fixture(scope="session")
def settings(database_url: str, alembic_config: Config) -> Settings:
    return Settings(
        _env_file=None,
        environment=Environment.TEST,
        log_level="DEBUG",
        database_url=PostgresDsn(database_url),
        team_url=TEAM_URL,
        enquiry_retention_days=365,
    )


@pytest.fixture(scope="session")
async def app(settings: Settings) -> AsyncIterator[FastAPI]:
    quick = Passwords(PasswordHasher(time_cost=1, memory_cost=8, parallelism=1))
    app = create_app(settings, quick)
    async with app.router.lifespan_context(app):
        yield app


@pytest.fixture
async def db(app: FastAPI) -> AsyncIterator[AsyncSession]:
    """For preparing and checking rows. The API uses its own connections, as in real life."""
    async with app.state.sessions() as db:
        yield db


@pytest.fixture(autouse=True)
async def _empty_tables(app: FastAPI) -> None:
    """Before each test, so that nothing is left over from a run that was stopped."""
    async with app.state.sessions() as db:
        for table in ("enquiries", "team_sessions", "team_members"):
            await db.execute(text(f"DELETE FROM {table}"))  # noqa: S608 - fixed names
        await db.commit()


@pytest.fixture
def passwords(app: FastAPI) -> Passwords:
    passwords: Passwords = app.state.passwords
    return passwords


@pytest.fixture
async def visitor(app: FastAPI) -> AsyncIterator[AsyncClient]:
    """A browser on the public website."""
    async with AsyncClient(
        transport=ASGITransport(app), base_url=PUBLIC_URL, headers={"Origin": PUBLIC_URL}
    ) as client:
        yield client


@pytest.fixture
async def team_page(app: FastAPI) -> AsyncIterator[AsyncClient]:
    """A browser on the team page where nobody is signed in."""
    async with AsyncClient(
        transport=ASGITransport(app), base_url=TEAM_URL, headers={"Origin": TEAM_URL}
    ) as client:
        yield client


@pytest.fixture
async def asha(db: AsyncSession, passwords: Passwords) -> TeamMember:
    return await add_member(db, passwords)


@pytest.fixture
async def team(team_page: AsyncClient, asha: TeamMember) -> AsyncClient:
    """The same browser with Asha signed in."""
    response = await sign_in(team_page)
    assert response.status_code == 200
    return team_page
