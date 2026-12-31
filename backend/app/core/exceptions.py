"""Errors that a caller can understand. `error_handlers` turns them into HTTP answers."""

from collections.abc import Mapping, Sequence
from typing import Any

type Details = Mapping[str, Any] | Sequence[Mapping[str, Any]]


class DomainError(Exception):
    code = "error"

    def __init__(
        self, message: str, *, code: str | None = None, details: Details | None = None
    ) -> None:
        super().__init__(message)
        self.message = message
        self.code = code or type(self).code
        self.details: Details = details if details is not None else {}


class InvalidInputError(DomainError):
    code = "validation_error"


class InvalidLinkError(DomainError):
    code = "invalid_link"


class NotAuthenticatedError(DomainError):
    code = "unauthenticated"


class PermissionDeniedError(DomainError):
    code = "forbidden"


class NotFoundError(DomainError):
    code = "not_found"


class ConflictError(DomainError):
    code = "conflict"
