"""Builds the application. Tests call this with their own settings."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.api import health, v1
from app.core.config import Settings
from app.core.database import create_engine, create_session_factory
from app.core.error_handlers import add_error_handlers
from app.core.logging import configure_logging
from app.core.middleware import RequestContextMiddleware
from app.core.security import Passwords


def create_app(settings: Settings | None = None, passwords: Passwords | None = None) -> FastAPI:
    settings = settings or Settings()
    configure_logging(settings.log_level)
    engine = create_engine(settings)

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        yield
        await engine.dispose()

    app = FastAPI(
        title="InstaViv AI API",
        version="1.0.0",
        docs_url=None if settings.is_production else "/docs",
        openapi_url=None if settings.is_production else "/openapi.json",
        redoc_url=None,
        redirect_slashes=False,
        generate_unique_id_function=lambda route: route.name,
        lifespan=lifespan,
    )
    app.state.settings = settings
    app.state.sessions = create_session_factory(engine)
    app.state.passwords = passwords or Passwords()
    app.add_middleware(RequestContextMiddleware)
    add_error_handlers(app)
    app.include_router(health.router)
    app.include_router(v1.router)
    return app
