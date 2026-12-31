"""Which errors a route can answer with, for the API description."""

from typing import Any

from pydantic import BaseModel

from app.schemas.errors import ErrorResponse, StatusChangedResponse, ValidationErrorResponse


def error(description: str, model: type[BaseModel] = ErrorResponse) -> dict[str, Any]:
    return {"description": description, "model": model}


_usual = {
    400: error("The link is unknown, used or expired"),
    401: error("Not signed in"),
    403: error("The request does not come from the team page"),
    404: error("The enquiry does not exist"),
    409: error("Someone else changed the status in the meantime", StatusChangedResponse),
    422: error("The input is not valid", ValidationErrorResponse),
    429: error("Too many requests. Sent by Nginx, with `Retry-After`"),
    503: error("The database does not answer"),
}


def errors(*codes: int) -> dict[int | str, dict[str, Any]]:
    """The usual descriptions. Every route needs the database, so 503 is always included."""
    return {code: _usual[code] for code in (*codes, 503)}
