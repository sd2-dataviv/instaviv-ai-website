"""What the enquiry endpoints accept and return."""

import re
from datetime import datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import AfterValidator, BaseModel, BeforeValidator, ConfigDict, Field
from pydantic_core import PydanticCustomError

from app.models.enums import Course, EnquiryStatus, PreferredLanguage
from app.models.team import TeamMember
from app.schemas.text import clean_line, clean_name

# The rules of the form on the old website, so nobody who could enquire there is turned away.
# \u200c and \u200d are the joiners of Hindi, \u0970 is its sign for short forms such as "Dr".
# \u2019 is the curly apostrophe.
NAME_PATTERN = r"^\p{L}[\p{L}\p{M}\u200c\u200d\u0970 .'\u2019-]*$"
EMAIL_PATTERN = r"^[A-Za-z0-9_][A-Za-z0-9._%+-]*@([A-Za-z0-9-]+\.)+[A-Za-z]{2,}$"


def _email(value: str) -> str:
    if ".." in value:
        raise PydanticCustomError("email_invalid", "Not a valid email address")
    return value.lower()


def _phone(value: str) -> str:
    """Keeps the digits and a leading plus sign."""
    digits = re.sub(r"[^0-9]", "", value)
    # \u2010 to \u2015 are the hyphens and dashes of word processors.
    looks_right = re.fullmatch(r"\+?[0-9 ()\u2010-\u2015-]+", value) is not None
    if not looks_right or not 10 <= len(digits) <= 15 or len(set(digits)) == 1:
        raise PydanticCustomError("phone_invalid", "Not a valid phone number")
    return f"+{digits}" if value.startswith("+") else digits


def _shortened(limit: int) -> BeforeValidator:
    """Cuts long values instead of rejecting them: the visitor can neither see nor fix them."""

    def shorten(value: object) -> object:
        text = clean_line(value)
        return text[:limit] if isinstance(text, str) else text

    return BeforeValidator(shorten)


def _none_if_empty(value: str | None) -> str | None:
    return value or None


CampaignValue = Annotated[
    str | None,
    _shortened(200),
    AfterValidator(_none_if_empty),
    Field(description="Longer values are cut at 200 characters."),
]


class EnquiryCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: Annotated[
        str,
        BeforeValidator(clean_name),
        Field(
            min_length=2,
            max_length=80,
            pattern=NAME_PATTERN,
            description="Starts with a letter of any script. Then letters, spaces, . ' and -.",
        ),
    ]
    email: Annotated[
        str,
        BeforeValidator(clean_line),
        Field(max_length=120, pattern=EMAIL_PATTERN, description="Stored in lower case."),
        AfterValidator(_email),
    ]
    phone: Annotated[
        str,
        BeforeValidator(clean_line),
        AfterValidator(_phone),
        Field(description="10 to 15 digits. Spaces, hyphens, brackets and a leading + are fine."),
    ]
    course: Course
    preferred_language: PreferredLanguage
    consent: Literal[True]
    consent_version: Annotated[
        str,
        Field(
            max_length=40, pattern=r"^[A-Za-z0-9._-]+$", description="The wording that was shown."
        ),
    ]
    page: Annotated[
        str, _shortened(2048), Field(description="Longer values are cut at 2048 characters.")
    ]
    utm_source: CampaignValue = None
    utm_medium: CampaignValue = None
    utm_campaign: CampaignValue = None
    utm_term: CampaignValue = None
    utm_content: CampaignValue = None
    website: Annotated[
        str, Field(description="Hidden trap for programs that fill in every field. Leave it empty.")
    ] = ""


class EnquiryReceipt(BaseModel):
    id: UUID
    course: Course
    received_at: datetime


def _full_name(member: TeamMember | None) -> str | None:
    return member.full_name if member else None


MemberName = Annotated[str | None, BeforeValidator(_full_name)]


class StatusChange(BaseModel):
    """The current status, who set it and when."""

    model_config = ConfigDict(from_attributes=True)

    status: EnquiryStatus
    status_changed_by: MemberName
    status_changed_at: datetime | None


class EnquiryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    email: str
    phone: str
    course: Course
    preferred_language: PreferredLanguage
    status: EnquiryStatus
    status_changed_at: datetime | None
    status_changed_by: MemberName
    page: str = Field(validation_alias="page_url")
    utm_source: str | None
    utm_medium: str | None
    utm_campaign: str | None
    utm_term: str | None
    utm_content: str | None
    received_at: datetime = Field(validation_alias="created_at")


class EnquiryList(BaseModel):
    items: list[EnquiryRead]
    next_cursor: str | None
    new_count: int = Field(description="All enquiries with status `new`, whatever the filter.")


class EnquirySearch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    text: Annotated[
        str,
        BeforeValidator(clean_line),
        Field(min_length=2, max_length=120, description="A phone number, an email or a name."),
    ]


class EnquirySearchResult(BaseModel):
    items: list[EnquiryRead]


class EnquiryStatusUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: EnquiryStatus
    expected_status: Annotated[
        EnquiryStatus, Field(description="The status that the team member saw.")
    ]
