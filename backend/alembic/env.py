"""Runs migrations with the settings of the application."""

import asyncio
import sys

from alembic import context
from sqlalchemy import Connection, pool
from sqlalchemy.ext.asyncio import create_async_engine

from app.core.config import Settings
from app.core.logging import configure_logging
from app.models import Base

settings = Settings()
# Not to the standard output, which is the migration itself with `alembic upgrade --sql`.
configure_logging(settings.log_level, sys.stderr)


def migrate(connection: Connection) -> None:
    context.configure(connection=connection, target_metadata=Base.metadata)
    with context.begin_transaction():
        context.run_migrations()


async def migrate_online() -> None:
    engine = create_async_engine(
        str(settings.database_url),
        poolclass=pool.NullPool,
        hide_parameters=True,
        # A migration that has to wait for a busy table gives up instead of blocking the website.
        connect_args={"timeout": 5, "server_settings": {"lock_timeout": "5000"}},
    )
    async with engine.connect() as connection:
        await connection.run_sync(migrate)
    await engine.dispose()


if context.is_offline_mode():
    context.configure(
        url=str(settings.database_url), target_metadata=Base.metadata, literal_binds=True
    )
    with context.begin_transaction():
        context.run_migrations()
else:
    asyncio.run(migrate_online())
