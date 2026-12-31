"""Cells that a spreadsheet would run or change."""

from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

import pytest

from app.schemas.enquiry import EnquiryRead
from app.services.enquiry_csv import csv_file, csv_header, csv_row
from tests.helpers import build_enquiry


def cells(**changes: Any) -> dict[str, str]:
    moment = datetime(2026, 12, 30, 20, 45, tzinfo=UTC)
    enquiry = build_enquiry(id=uuid4(), created_at=moment, status="new", **changes)
    return dict(zip(csv_header(), csv_row(EnquiryRead.model_validate(enquiry)), strict=True))


@pytest.mark.parametrize("start", ["=", "+", "-", "@", "\t", "\r", "\n", "\uff1d"])
def test_formulas_become_text(start: str) -> None:
    assert cells(utm_source=f"{start}1+1")["UTM source"] == f"'{start}1+1"


def test_programs_that_split_at_semicolons_find_no_formula_inside_a_cell() -> None:
    file = csv_file([["x;=1+1", 'say "hi"']]).decode("utf-8-sig")
    assert file.splitlines()[1:] == ['"x;=1+1","say ""hi"""']


def test_other_values_stay_as_they_are() -> None:
    row = cells(utm_source="1=1")
    assert (row["UTM source"], row["UTM medium"], row["Status changed by"]) == ("1=1", "", "")
    assert row["Received (Indian time)"] == "2026-12-31 02:15"


@pytest.mark.parametrize(
    ("stored", "shown"),
    [
        ("+919000012345", "91 90000 12345"),
        ("9000012345", "90000 12345"),
        ("14155550100", "1 41555 50100"),
    ],
)
def test_phone_numbers_stay_text(stored: str, shown: str) -> None:
    assert cells(phone=stored)["Phone"] == shown
