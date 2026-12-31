"""What the enquiry form accepts, and how it is cleaned before it is stored."""

import pytest
from pydantic import ValidationError

from app.schemas.enquiry import EnquiryCreate
from tests.helpers import FORM


def field(name: str, value: object) -> object:
    return getattr(EnquiryCreate.model_validate(FORM | {name: value}), name)


@pytest.mark.parametrize(
    ("typed", "stored"),
    [
        ("  Meera   Joshi ", "Meera Joshi"),
        ("अनीता शर्मा", "अनीता शर्मा"),
        ("क्\u200dष", "क्\u200dष"),  # an invisible joiner that belongs to the word
        ("O\u2019Brien-D'Souza Jr.", "O\u2019Brien-D'Souza Jr."),
        ("Jose\u0301", "Jos\u00e9"),
        ("\u200bMeera\ufeff", "Meera"),
        ("Meera \u200b Joshi", "Meera Joshi"),
        (
            "\u0921\u0949\u0970 \u0905\u0928\u0940\u0924\u093e",
            "\u0921\u0949\u0970 \u0905\u0928\u0940\u0924\u093e",
        ),  # "Dr" with its own sign
        ("Li", "Li"),
        ("x" * 80, "x" * 80),
    ],
)
def test_names_in_any_script(typed: str, stored: str) -> None:
    assert field("name", typed) == stored


@pytest.mark.parametrize("typed", ["M", "x" * 81, "=1+1", "Meera9", "https://spam.example", "", 5])
def test_names_that_are_refused(typed: object) -> None:
    with pytest.raises(ValidationError):
        field("name", typed)


@pytest.mark.parametrize(
    ("typed", "stored"),
    [
        ("9000012345", "9000012345"),
        ("+91 90000-12345", "+919000012345"),
        ("\u202a+91 90000\u00a012345\u202c", "+919000012345"),  # copied from a contact list
        ("(0091) 90000 12345", "00919000012345"),
        ("90000\u201112345", "9000012345"),  # hyphens as word processors write them
        ("+91 90000 \u2013 12345", "+919000012345"),
    ],
)
def test_phone_numbers(typed: str, stored: str) -> None:
    assert field("phone", typed) == stored


@pytest.mark.parametrize(
    "typed", ["123456789", "1" * 16, "0000000000", "90000x12345", "90000+12345", "", None]
)
def test_phone_numbers_that_are_refused(typed: object) -> None:
    with pytest.raises(ValidationError):
        field("phone", typed)


def test_email_is_stored_in_lower_case() -> None:
    assert field("email", " Meera.J+ai@Example.CO.IN\u200b") == "meera.j+ai@example.co.in"


@pytest.mark.parametrize(
    "typed",
    ["meera", "meera@", "me..era@example.com", "=x@example.com", f"{'m' * 110}@example.com"],
)
def test_emails_that_are_refused(typed: str) -> None:
    with pytest.raises(ValidationError):
        field("email", typed)


def test_values_the_visitor_cannot_see_are_cut_or_cleaned_instead_of_refused() -> None:
    assert field("utm_source", "i" * 201) == "i" * 200
    assert field("utm_source", "\x00\n") is None
    assert field("page", "/enroll\r\nX") == "/enroll X"
