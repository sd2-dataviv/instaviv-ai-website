"""The process must not start with missing or dangerous settings."""

import pytest
from pydantic import ValidationError

from app.core.config import Settings

GOOD = {
    "ENVIRONMENT": "production",
    "DATABASE_URL": "postgresql+asyncpg://app:very-secret@db:5432/app",
    "TEAM_URL": "https://team.example.in",
}


def load(monkeypatch: pytest.MonkeyPatch, **changes: str | None) -> Settings:
    for name in (*GOOD, "ENQUIRY_RETENTION_DAYS", "LOG_LEVEL"):
        monkeypatch.delenv(name, raising=False)
    for name, value in (GOOD | changes).items():
        if value is not None:
            monkeypatch.setenv(name, value)
    return Settings(_env_file=None)


def test_production_is_the_default(monkeypatch: pytest.MonkeyPatch) -> None:
    settings = load(monkeypatch, ENVIRONMENT=None)
    assert settings.is_production
    assert settings.enquiry_retention_days == 365


@pytest.mark.parametrize(
    "changes",
    [
        {"DATABASE_URL": None},
        {"DATABASE_URL": "postgresql://app:very-secret@db/app"},
        {"TEAM_URL": None},
        {"TEAM_URL": "http://team.example.in"},
        {"TEAM_URL": "https://team.example.in/team"},
        {"TEAM_URL": "team.example.in"},
        {"ENQUIRY_RETENTION_DAYS": "89"},
        {"ENVIRONMENT": "live"},
        {"LOG_LEVEL": "WARNING"},  # would lose the ids of deleted enquiries
    ],
)
def test_wrong_settings_stop_the_start_without_showing_the_password(
    monkeypatch: pytest.MonkeyPatch, changes: dict[str, str | None]
) -> None:
    with pytest.raises(ValidationError) as error:
        load(monkeypatch, **changes)
    assert "very-secret" not in str(error.value)


@pytest.mark.parametrize(
    ("written", "origin"),
    [
        ("https://Team.Example.in/", "https://team.example.in"),
        ("https://team.example.in:443", "https://team.example.in"),
        ("http://localhost:3000", "http://localhost:3000"),
    ],
)
def test_team_url_is_brought_into_the_form_browsers_send(
    monkeypatch: pytest.MonkeyPatch, written: str, origin: str
) -> None:
    assert load(monkeypatch, ENVIRONMENT="development", TEAM_URL=written).team_url == origin


def test_password_is_not_shown_when_settings_are_printed(monkeypatch: pytest.MonkeyPatch) -> None:
    assert "very-secret" not in repr(load(monkeypatch))
