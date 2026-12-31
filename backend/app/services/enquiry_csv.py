"""The team's download as a file for Excel, Google Sheets and LibreOffice."""

import csv
import io
from collections.abc import Callable, Iterable
from datetime import datetime

from app.core.times import in_india
from app.schemas.enquiry import EnquiryRead

# A spreadsheet runs a cell that starts like this. The last four are the wide forms of = + - @.
_FORMULA_STARTS = tuple("=+-@\t\r\n\uff1d\uff0b\uff0d\uff20")


def _time(value: datetime | None) -> str | None:
    return in_india(value) if value else None


def _phone(value: str) -> str:
    """`91 95609 91655`: spreadsheets keep it as text and do not take a plus sign for a formula."""
    digits = value.removeprefix("+")
    return f"{digits[:-10]} {digits[-10:-5]} {digits[-5:]}".strip()


_columns: dict[str, Callable[[EnquiryRead], str | None]] = {
    "Received (Indian time)": lambda e: _time(e.received_at),
    "Name": lambda e: e.name,
    "Phone": lambda e: _phone(e.phone),
    "Email": lambda e: e.email,
    "Course": lambda e: e.course,
    "Preferred language": lambda e: e.preferred_language,
    "Status": lambda e: e.status,
    "Status changed (Indian time)": lambda e: _time(e.status_changed_at),
    "Status changed by": lambda e: e.status_changed_by,
    "Page": lambda e: e.page,
    "UTM source": lambda e: e.utm_source,
    "UTM medium": lambda e: e.utm_medium,
    "UTM campaign": lambda e: e.utm_campaign,
    "UTM term": lambda e: e.utm_term,
    "UTM content": lambda e: e.utm_content,
    "ID": lambda e: str(e.id),
}


def _cell(value: str | None) -> str:
    text = value or ""
    return f"'{text}" if text.startswith(_FORMULA_STARTS) else text


def csv_header() -> list[str]:
    return list(_columns)


def csv_row(enquiry: EnquiryRead) -> list[str]:
    return [_cell(read(enquiry)) for read in _columns.values()]


def csv_file(rows: Iterable[list[str]]) -> bytes:
    text = io.StringIO(newline="")
    # In quotes, because some programs also split at a semicolon and would find formulas behind it.
    writer = csv.writer(text, quoting=csv.QUOTE_ALL)
    writer.writerow(csv_header())
    writer.writerows(rows)
    # Without the byte order mark Excel would not show Hindi names correctly.
    return text.getvalue().encode("utf-8-sig")
