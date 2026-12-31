"""The one format in which the API reports errors."""

from typing import Any

from pydantic import BaseModel

from app.schemas.enquiry import StatusChange


class ErrorBody(BaseModel):
    code: str
    message: str
    details: dict[str, Any]


class ErrorResponse(BaseModel):
    error: ErrorBody
    request_id: str | None


class FieldProblem(BaseModel):
    """Names the field and the rule. The submitted value is never repeated."""

    field: str
    code: str


class ValidationErrorBody(BaseModel):
    code: str
    message: str
    details: list[FieldProblem]


class ValidationErrorResponse(BaseModel):
    error: ValidationErrorBody
    request_id: str | None


class StatusChangedBody(BaseModel):
    code: str
    message: str
    details: StatusChange


class StatusChangedResponse(BaseModel):
    error: StatusChangedBody
    request_id: str | None
