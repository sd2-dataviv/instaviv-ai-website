"""Enquiries: anyone may send one, team members work with them."""

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Header, Query, Response

from app.api.errors import error, errors
from app.core.deps import CurrentMember, Enquiries, TeamOriginOnly
from app.core.times import INDIA, utc_now
from app.models.enums import Course, EnquiryStatus
from app.schemas.enquiry import (
    EnquiryCreate,
    EnquiryList,
    EnquiryRead,
    EnquiryReceipt,
    EnquirySearch,
    EnquirySearchResult,
    EnquiryStatusUpdate,
)

router = APIRouter(prefix="/enquiries", tags=["enquiries"])


@router.post(
    "",
    status_code=201,
    summary="Send an enquiry",
    responses=errors(422, 429) | {409: error("The key belongs to a different enquiry")},
)
async def create_enquiry(
    data: EnquiryCreate,
    idempotency_key: Annotated[
        UUID, Header(description="A new random UUID for each enquiry. A retry keeps it.")
    ],
    enquiries: Enquiries,
) -> EnquiryReceipt:
    return await enquiries.submit(data, idempotency_key)


@router.get("", summary="List enquiries, newest first", responses=errors(401, 422))
async def list_enquiries(
    member: CurrentMember,
    enquiries: Enquiries,
    status: EnquiryStatus | None = None,
    course: Course | None = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    cursor: Annotated[
        str | None, Query(max_length=200, description="`next_cursor` of the previous page.")
    ] = None,
) -> EnquiryList:
    page = await enquiries.list_page(
        member, status=status, course=course, limit=limit, cursor=cursor
    )
    return EnquiryList.model_validate(page, from_attributes=True)


@router.get(
    "/export",
    summary="Download enquiries as a CSV file",
    response_class=Response,
    responses=errors(401, 422)
    | {200: {"description": "CSV file", "content": {"text/csv": {"schema": {"type": "string"}}}}},
)
async def export_enquiries(
    member: CurrentMember,
    enquiries: Enquiries,
    status: EnquiryStatus | None = None,
    course: Course | None = None,
) -> Response:
    content = await enquiries.export(member, status=status, course=course)
    today = utc_now().astimezone(INDIA).date()
    return Response(
        content,
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="enquiries-{today}.csv"'},
    )


@router.post(
    "/search",
    summary="Find enquiries by phone, email or name",
    description="At most 50, newest first. The text is in the body, so that no log contains it.",
    dependencies=[TeamOriginOnly],
    responses=errors(401, 403, 422),
)
async def search_enquiries(
    member: CurrentMember, data: EnquirySearch, enquiries: Enquiries
) -> EnquirySearchResult:
    found = await enquiries.search(member, data.text)
    return EnquirySearchResult(items=[EnquiryRead.model_validate(enquiry) for enquiry in found])


@router.patch(
    "/{enquiry_id}",
    summary="Change the status of an enquiry",
    dependencies=[TeamOriginOnly],
    responses=errors(401, 403, 404, 409, 422),
)
async def change_enquiry_status(
    enquiry_id: UUID, member: CurrentMember, data: EnquiryStatusUpdate, enquiries: Enquiries
) -> EnquiryRead:
    return EnquiryRead.model_validate(await enquiries.change_status(member, enquiry_id, data))
