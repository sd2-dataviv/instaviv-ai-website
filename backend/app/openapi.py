"""Writes `openapi.json`, from which the website generates its types.

Run it after every change of the API: `uv run python -m app.openapi`.
"""

import json
from pathlib import Path

from pydantic import PostgresDsn

from app.core.config import Environment, Settings
from app.factory import create_app

FILE = Path(__file__).resolve().parents[1] / "openapi.json"


def openapi_text() -> str:
    # Fixed settings, so that the result is the same on every machine. Nothing connects to them.
    settings = Settings(
        _env_file=None,
        environment=Environment.TEST,
        log_level="INFO",
        database_url=PostgresDsn("postgresql+asyncpg://localhost/unused"),
        team_url="https://team.example.in",
        enquiry_retention_days=365,
    )
    document = create_app(settings).openapi()
    return json.dumps(document, indent=2, sort_keys=True, ensure_ascii=False) + "\n"


if __name__ == "__main__":
    FILE.write_text(openapi_text(), encoding="utf-8", newline="\n")
