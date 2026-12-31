"""The team lists, finds and downloads enquiries."""

import csv
import io
from datetime import UTC, datetime, timedelta
from typing import Any
from uuid import UUID

import pytest
import time_machine
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import TeamMember
from tests.conftest import LogCollector
from tests.helpers import build_enquiry, save, send_form

LIST = "/api/v1/enquiries"
MOMENT = datetime(2026, 12, 30, 20, 45, tzinfo=UTC)


async def names(client: AsyncClient, **params: Any) -> list[str]:
    response = await client.get(LIST, params=params)
    assert response.status_code == 200
    return [item["name"] for item in response.json()["items"]]


async def found(client: AsyncClient, text: str) -> set[str]:
    response = await client.post(f"{LIST}/search", json={"text": text})
    assert response.status_code == 200
    return {item["name"] for item in response.json()["items"]}


async def test_enquiry_from_the_form_appears_with_all_fields(
    team: AsyncClient, visitor: AsyncClient
) -> None:
    receipt = (await send_form(visitor, utm_source="instagram", utm_campaign="launch")).json()
    page = (await team.get(LIST)).json()
    assert page == {
        "items": [
            {
                "id": receipt["id"],
                "name": "Meera Joshi",
                "email": "meera@example.com",
                "phone": "+919000012345",
                "course": "ai-beginner",
                "preferred_language": "en",
                "status": "new",
                "status_changed_at": None,
                "status_changed_by": None,
                "page": "/enroll?course=ai-beginner",
                "utm_source": "instagram",
                "utm_medium": None,
                "utm_campaign": "launch",
                "utm_term": None,
                "utm_content": None,
                "received_at": receipt["received_at"],
            }
        ],
        "next_cursor": None,
        "new_count": 1,
    }


async def test_list_is_newest_first_and_can_be_filtered(
    team: AsyncClient, db: AsyncSession
) -> None:
    await save(
        db,
        build_enquiry(name="Old", created_at=MOMENT - timedelta(days=2), status="contacted"),
        build_enquiry(name="Newest", created_at=MOMENT, course="ai-for-kids"),
        build_enquiry(name="Middle", created_at=MOMENT - timedelta(days=1)),
    )
    assert await names(team) == ["Newest", "Middle", "Old"]
    assert await names(team, status="new") == ["Newest", "Middle"]
    assert await names(team, status="new", course="ai-for-kids") == ["Newest"]
    assert await names(team, status="closed") == []
    assert (await team.get(LIST, params={"status": "closed"})).json()["new_count"] == 2


async def test_paging_has_no_gaps_or_repeats_when_times_are_equal(
    team: AsyncClient, db: AsyncSession
) -> None:
    rows = [build_enquiry(created_at=MOMENT) for _ in range(7)]
    await save(db, *rows)
    seen: list[UUID] = []
    params: dict[str, Any] = {"limit": 3}
    for size in (3, 3, 1):
        page = (await team.get(LIST, params=params)).json()
        assert len(page["items"]) == size
        seen += [UUID(item["id"]) for item in page["items"]]
        params["cursor"] = page["next_cursor"]
        # Someone enquires while the member is reading.
        await save(db, build_enquiry(created_at=MOMENT + timedelta(minutes=1)))
    assert page["next_cursor"] is None
    assert seen == sorted((row.id for row in rows), reverse=True)


async def test_page_that_is_exactly_full_has_no_next_page(
    team: AsyncClient, db: AsyncSession
) -> None:
    await save(db, *(build_enquiry() for _ in range(3)))
    assert (await team.get(LIST, params={"limit": 3})).json()["next_cursor"] is None


@pytest.mark.parametrize(
    ("params", "field"),
    [
        ({"limit": 0}, "limit"),
        ({"limit": 101}, "limit"),
        ({"status": "lost"}, "status"),
        ({"course": "x"}, "course"),
        ({"cursor": "made-up"}, "cursor"),
    ],
)
async def test_invalid_filters_are_refused(
    team: AsyncClient, params: dict[str, Any], field: str
) -> None:
    response = await team.get(LIST, params=params)
    assert response.status_code == 422
    assert [problem["field"] for problem in response.json()["error"]["details"]] == [field]


async def test_find_by_phone_in_any_spelling_email_and_name(
    team: AsyncClient, db: AsyncSession, log: LogCollector
) -> None:
    await save(
        db,
        build_enquiry(name="Meera Joshi", phone="+919000012345", email="meera_j@example.com"),
        build_enquiry(name="अनीता शर्मा", phone="9000054321", email="anita@example.com"),
        build_enquiry(name="Dev", phone="09000012345", email="dev@example.com"),
    )
    for spelling in ("+91 90000 12345", "9000012345", "090000-12345", "(91) 90000 12345"):
        assert await found(team, spelling) == {"Meera Joshi", "Dev"}
    assert await found(team, "54321") == {"अनीता शर्मा"}
    assert await found(team, "ANITA@example.com") == {"अनीता शर्मा"}
    assert await found(team, "joshi") == {"Meera Joshi"}
    assert await found(team, " शर्मा ") == {"अनीता शर्मा"}
    # These are ordinary characters here, not placeholders for others.
    assert await found(team, "a_j") == {"Meera Joshi"}
    assert await found(team, "a_i") == set()
    assert await found(team, "%%") == set()
    assert "joshi" not in log.text.lower()


async def test_find_names_that_look_the_same(team: AsyncClient, db: AsyncSession) -> None:
    """Phones write a curly apostrophe, and some Hindi keyboards add joiners that nobody sees."""
    for name in (
        "Maria D\u2019Souza",
        "Peter D'Souza",
        "\u0915\u094d\u200d\u0937\u092e\u093e",
        "\u0915\u094d\u0937\u092e\u093e",
    ):
        await save(db, build_enquiry(name=name))
    for spelling in ("D'Souza", "d\u2019souza"):
        assert await found(team, spelling) == {"Maria D\u2019Souza", "Peter D'Souza"}
    for spelling in ("\u0915\u094d\u200d\u0937\u092e\u093e", "\u0915\u094d\u0937\u092e\u093e"):
        assert len(await found(team, spelling)) == 2


async def test_search_returns_the_50_newest(team: AsyncClient, db: AsyncSession) -> None:
    times = [MOMENT + timedelta(minutes=minute) for minute in range(52)]
    await save(db, *(build_enquiry(created_at=time) for time in times))
    response = await team.post(f"{LIST}/search", json={"text": "Meera"})
    received = [datetime.fromisoformat(item["received_at"]) for item in response.json()["items"]]
    assert received == times[:1:-1]


@pytest.mark.parametrize(
    "body",
    [{"text": "x"}, {"text": "  "}, {"text": "\u200c\u200d"}, {}, {"text": "ok", "extra": 1}],
)
async def test_search_needs_two_characters(team: AsyncClient, body: dict[str, Any]) -> None:
    assert (await team.post(f"{LIST}/search", json=body)).status_code == 422


async def test_download_matches_the_filter_and_is_safe_to_open(
    team: AsyncClient, asha: TeamMember, db: AsyncSession, log: LogCollector
) -> None:
    formula = '=HYPERLINK("https://evil.example","x")'
    row = build_enquiry(name="अनीता शर्मा", created_at=MOMENT, utm_source=formula, page_url="-1")
    await save(db, row, build_enquiry(name="Other", course="ai-for-kids"))
    with time_machine.travel(MOMENT):
        response = await team.get(f"{LIST}/export", params={"course": "ai-beginner"})
    assert response.headers["content-type"] == "text/csv; charset=utf-8"
    expected_name = 'attachment; filename="enquiries-2026-12-31.csv"'
    assert response.headers["content-disposition"] == expected_name, "the date is the Indian one"
    assert response.content.startswith(b"\xef\xbb\xbf")

    [line] = csv.DictReader(io.StringIO(response.content.decode("utf-8-sig")))
    assert line["Received (Indian time)"] == "2026-12-31 02:15"
    assert (line["Name"], line["Phone"]) == ("अनीता शर्मा", "91 90000 12345")
    assert (line["UTM source"], line["Page"]) == (f"'{formula}", "'-1")
    assert (line["Status changed by"], line["ID"]) == ("", str(row.id))
    [event] = log.events("enquiries_exported")
    assert (event["member_id"], event["count"]) == (str(asha.id), 1)


async def test_download_has_the_right_value_in_every_column_and_the_newest_first(
    team: AsyncClient, asha: TeamMember, db: AsyncSession
) -> None:
    changed = {"status": "closed", "status_changed_at": MOMENT, "status_changed_by_id": asha.id}
    campaign = {f"utm_{part}": part for part in ("source", "medium", "campaign", "term", "content")}
    for name, hours in (("Old", 0), ("Newest", 2), ("Middle", 1)):
        time = MOMENT + timedelta(hours=hours)
        await save(
            db,
            build_enquiry(
                name=name, created_at=time, preferred_language="hi", **changed, **campaign
            ),
        )
    await save(db, build_enquiry(name="Still new"))
    response = await team.get(f"{LIST}/export", params={"status": "closed"})
    lines = list(csv.DictReader(io.StringIO(response.content.decode("utf-8-sig"))))
    assert [line["Name"] for line in lines] == ["Newest", "Middle", "Old"]
    assert lines[0] == {
        "Received (Indian time)": "2026-12-31 04:15",
        "Name": "Newest",
        "Phone": "91 90000 12345",
        "Email": "meera@example.com",
        "Course": "ai-beginner",
        "Preferred language": "hi",
        "Status": "closed",
        "Status changed (Indian time)": "2026-12-31 02:15",
        "Status changed by": "Asha Rao",
        "Page": "/enroll",
        "UTM source": "source",
        "UTM medium": "medium",
        "UTM campaign": "campaign",
        "UTM term": "term",
        "UTM content": "content",
        "ID": lines[0]["ID"],
    }


async def test_download_contains_every_match(team: AsyncClient, db: AsyncSession) -> None:
    await save(db, *(build_enquiry() for _ in range(1100)))
    response = await team.get(f"{LIST}/export")
    ids = {line["ID"] for line in csv.DictReader(io.StringIO(response.text))}
    assert len(ids) == 1100
