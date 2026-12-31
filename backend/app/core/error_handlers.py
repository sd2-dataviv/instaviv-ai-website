"""Turns every error into the one format in which the API reports errors."""

import logging
from collections.abc import Mapping, Sequence
from http import HTTPStatus

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import InterfaceError, OperationalError
from sqlalchemy.exc import TimeoutError as NoFreeConnectionError
from starlette.exceptions import HTTPException

from app.core import exceptions
from app.core.logging import describe_database_error, request_id

logger = logging.getLogger(__name__)

_status_codes = {
    exceptions.InvalidLinkError: 400,
    exceptions.NotAuthenticatedError: 401,
    exceptions.PermissionDeniedError: 403,
    exceptions.NotFoundError: 404,
    exceptions.ConflictError: 409,
    exceptions.InvalidInputError: 422,
}


def error_response(
    status: int,
    code: str,
    message: str,
    details: exceptions.Details | None = None,
    headers: Mapping[str, str] | None = None,
) -> JSONResponse:
    error = {"code": code, "message": message, "details": details or {}}
    return JSONResponse({"error": error, "request_id": request_id.get()}, status, headers)


def _field(location: Sequence[str | int]) -> str:
    """The name of the field, or `body` when the body as a whole cannot be read."""
    names = [part for part in location[1:] if isinstance(part, str)]
    return names[-1] if names else str(location[0])


async def _domain_error(_: Request, error: exceptions.DomainError) -> JSONResponse:
    return error_response(_status_codes[type(error)], error.code, error.message, error.details)


async def _validation_error(_: Request, error: RequestValidationError) -> JSONResponse:
    # Pydantic also reports the submitted value. It is left out on purpose.
    problems = [{"field": _field(e["loc"]), "code": e["type"]} for e in error.errors()]
    return error_response(422, "validation_error", "The request is not valid.", problems)


async def _http_error(_: Request, error: HTTPException) -> JSONResponse:
    status = HTTPStatus(error.status_code)
    return error_response(status, status.name.lower(), status.phrase, headers=error.headers)


async def _database_unavailable(_: Request, error: Exception) -> JSONResponse:
    logger.error("database_error", extra=describe_database_error(error))
    return error_response(
        503, "service_unavailable", "The service is not available right now. Please try again."
    )


def add_error_handlers(app: FastAPI) -> None:
    """Everything that is not listed here is a bug. It ends in the middleware as a 500."""
    app.exception_handler(exceptions.DomainError)(_domain_error)
    app.exception_handler(RequestValidationError)(_validation_error)
    app.exception_handler(HTTPException)(_http_error)
    # Trying again can help here. When the database cannot be reached or does not answer, the driver
    # reports a plain network error.
    for passing in (OperationalError, InterfaceError, NoFreeConnectionError, OSError):
        app.exception_handler(passing)(_database_unavailable)
