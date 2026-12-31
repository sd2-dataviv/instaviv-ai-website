"""What the database itself guarantees, and how its structure changes."""

import asyncio
from enum import StrEnum

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import make_url, text
from sqlalchemy.exc import DBAPIError
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine

from app.models.enums import Course, EnquiryStatus, PreferredLanguage
from tests.helpers import build_enquiry, save
from tests.integration.conftest import create_if_missing


async def test_migrations_match_the_models(alembic_config: Config) -> None:
    # Fails when a model was changed without a migration.
    await asyncio.to_thread(command.check, alembic_config)


@pytest.mark.parametrize(
    ("field", "values"),
    [("course", Course), ("preferred_language", PreferredLanguage), ("status", EnquiryStatus)],
)
async def test_database_accepts_every_value_of_the_lists(
    db: AsyncSession, field: str, values: type[StrEnum]
) -> None:
    """The check above does not see these rules. A new course without a migration fails here."""
    await save(db, *(build_enquiry(**{field: value}) for value in values))


async def test_downgrade_never_deletes_enquiries(
    alembic_config: Config, database_url: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    url = make_url(database_url).set(database="app_downgrade_test")
    await create_if_missing(url)
    monkeypatch.setenv("DATABASE_URL", url.render_as_string(hide_password=False))
    await asyncio.to_thread(command.upgrade, alembic_config, "head")
    engine = create_async_engine(url)
    async with AsyncSession(engine) as db:
        await save(db, build_enquiry())
        with pytest.raises(DBAPIError, match="only copy"):
            await asyncio.to_thread(command.downgrade, alembic_config, "base")
        await db.execute(text("DELETE FROM enquiries"))
        await db.commit()
        await asyncio.to_thread(command.downgrade, alembic_config, "base")
        tables = "SELECT tablename FROM pg_tables WHERE schemaname = 'public'"
        assert list(await db.scalars(text(tables))) == ["alembic_version"]
    await engine.dispose()
