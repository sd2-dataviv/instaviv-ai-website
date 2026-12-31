"""Settings from the environment. The process does not start when one is missing or wrong."""

from enum import StrEnum
from pathlib import Path
from typing import Annotated, Literal, Self

from pydantic import AfterValidator, Field, HttpUrl, PostgresDsn, TypeAdapter, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_http_url = TypeAdapter(HttpUrl)


class Environment(StrEnum):
    DEVELOPMENT = "development"
    TEST = "test"
    STAGING = "staging"
    PRODUCTION = "production"


def _for_asyncpg(url: PostgresDsn) -> PostgresDsn:
    if url.scheme != "postgresql+asyncpg":
        raise ValueError("must start with postgresql+asyncpg://")
    return url


def _as_origin(value: str) -> str:
    """Brings an address into the form that browsers send as `Origin`: no path, no default port."""
    url = _http_url.validate_python(value)
    if url.path not in (None, "/") or url.query or url.fragment or url.username:
        raise ValueError("must be an address without a path, such as https://team.example.in")
    return str(url).removesuffix("/")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        # Local development only: the `.env` at the root of the repository. Images contain none.
        env_file=Path(__file__).resolve().parents[3] / ".env",
        extra="ignore",
        frozen=True,
        hide_input_in_errors=True,
    )

    # Production is the default, so a forgotten variable never opens anything.
    environment: Environment = Environment.PRODUCTION
    # Not less than INFO: the ids of deleted enquiries are needed after a backup was restored.
    log_level: Literal["DEBUG", "INFO"] = "INFO"
    database_url: Annotated[PostgresDsn, AfterValidator(_for_asyncpg), Field(repr=False)]
    # Address of the team page. Requests that change something must come from there.
    team_url: Annotated[str, AfterValidator(_as_origin)]
    # The privacy page tells visitors this period (frontend/src/content/*/privacy.ts).
    enquiry_retention_days: Annotated[int, Field(ge=90)] = 365

    @model_validator(mode="after")
    def _team_page_is_encrypted(self) -> Self:
        if self.is_production and not self.team_url.startswith("https://"):
            raise ValueError("TEAM_URL must start with https:// in production")
        return self

    @property
    def is_production(self) -> bool:
        return self.environment is Environment.PRODUCTION
