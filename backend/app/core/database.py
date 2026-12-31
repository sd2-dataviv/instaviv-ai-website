"""Connection pool and sessions."""

from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from app.core.config import Settings

type SessionFactory = async_sessionmaker[AsyncSession]

# The database ends a statement after this time. When it cannot even do that, because its disk hangs
# or the connection is dead, we give up a second later. The browser waits for 20 seconds.
STATEMENT_SECONDS = 15


def create_engine(settings: Settings) -> AsyncEngine:
    return create_async_engine(
        str(settings.database_url),
        # Error texts must not contain the values of a statement: they are contact details.
        hide_parameters=True,
        pool_size=5,
        max_overflow=5,
        pool_timeout=5,
        pool_pre_ping=True,
        connect_args={
            "timeout": 5,
            "command_timeout": STATEMENT_SECONDS + 1,
            "server_settings": {
                "application_name": "instaviv-ai-api",
                "timezone": "UTC",
                "statement_timeout": f"{STATEMENT_SECONDS}s",
                "idle_in_transaction_session_timeout": "15s",
            },
        },
    )


def create_session_factory(engine: AsyncEngine) -> SessionFactory:
    return async_sessionmaker(engine, expire_on_commit=False)
