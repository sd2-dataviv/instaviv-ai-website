"""The website generates its types from this file."""

import json

from app.openapi import FILE, openapi_text

OPEN_TO_EVERYBODY = {
    ("post", "/api/v1/enquiries"),
    ("post", "/api/v1/sessions"),
    ("post", "/api/v1/passwords"),
    ("get", "/health"),
    ("get", "/ready"),
}


def test_committed_api_description_is_up_to_date() -> None:
    assert FILE.read_text(encoding="utf-8") == openapi_text(), "run: uv run python -m app.openapi"


def test_all_other_addresses_ask_for_a_signed_in_member() -> None:
    """Fails for a new address that forgets to ask. Think twice before adding one to the list."""
    paths = json.loads(openapi_text())["paths"]
    without_sign_in = {
        (method, path)
        for path, methods in paths.items()
        for method, operation in methods.items()
        if not operation.get("security")
    }
    assert without_sign_in == OPEN_TO_EVERYBODY
