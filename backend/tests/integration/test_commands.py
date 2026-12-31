"""The commands of the operator, run as in a terminal."""

import asyncio
import json
import logging
import sys
from collections.abc import Awaitable, Callable, Iterator
from datetime import UTC, datetime, timedelta
from types import SimpleNamespace

import pytest
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app import cli
from app.core.security import Passwords
from app.models import Enquiry, TeamMember
from tests.helpers import TEAM_URL, add_member, build_enquiry, count, save, sign_in

type Run = Callable[..., Awaitable[tuple[int, str, list[dict[str, object]]]]]


@pytest.fixture
def run(
    database_url: str, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> Iterator[Run]:
    """Returns the exit code, what the operator sees and the lines for the log."""
    monkeypatch.setenv("ENVIRONMENT", "test")
    monkeypatch.setenv("LOG_LEVEL", "INFO")
    monkeypatch.setenv("DATABASE_URL", database_url)
    monkeypatch.setenv("TEAM_URL", TEAM_URL)
    monkeypatch.setenv("ENQUIRY_RETENTION_DAYS", "120")

    async def run(
        *arguments: str, typed: tuple[str, ...] = ()
    ) -> tuple[int, str, list[dict[str, object]]]:
        answers = list(typed)

        def answer(_: str) -> str:
            if not answers:
                raise EOFError  # as without a terminal
            return answers.pop(0)

        def answer_visibly(question: str) -> str:
            assert not sys.stdin.isatty(), "a terminal in the container repeats what is typed"
            return answer(question)

        monkeypatch.setattr(cli, "getpass", answer)
        monkeypatch.setattr("builtins.input", answer_visibly)
        capsys.readouterr()
        # In a thread, because a command starts its own event loop.
        code = await asyncio.to_thread(cli.main, arguments)
        output = capsys.readouterr()
        lines = output.err.splitlines()
        log = [json.loads(line) for line in lines if line.startswith("{")]
        messages = [line for line in lines if not line.startswith("{")]
        return code, output.out + "\n".join(messages), log

    root = logging.getLogger()
    handlers = root.handlers[:]
    yield run
    # A command sends the log to its own output, which is gone after the test.
    root.handlers[:] = handlers


async def test_account_from_start_to_end(
    run: Run, team_page: AsyncClient, db: AsyncSession
) -> None:
    code, shown, log = await run("add-member", "Ravi@Example.in", "Ravi Nair")
    assert code == 0
    link = next(line for line in shown.splitlines() if line.startswith("https://"))
    address, token = link.split("#")
    assert address == f"{TEAM_URL}/team/password"
    assert [event["event"] for event in log] == ["member_added"]
    assert token not in str(log)

    body = {"token": token, "password": "chosen by Ravi himself"}
    assert (await team_page.post("/api/v1/passwords", json=body)).status_code == 204
    ravi = {"email": "ravi@example.in", "password": body["password"]}
    assert (await sign_in(team_page, **ravi)).status_code == 200

    assert (await run("disable-member", "ravi@example.in"))[0] == 0
    assert (await team_page.get("/api/v1/sessions/current")).status_code == 401
    assert (await sign_in(team_page, **ravi)).status_code == 401
    code, shown, _ = await run("reset-password", "ravi@example.in")
    assert (code, "disabled" in shown) == (1, True)
    assert (await run("enable-member", "ravi@example.in"))[0] == 0
    assert (await sign_in(team_page, **ravi)).status_code == 200

    code, shown, _ = await run("reset-password", "ravi@example.in")
    assert (code, f"{address}#" in shown, token in shown) == (0, True, False)
    assert (await sign_in(team_page, **ravi)).status_code == 401


async def test_unlock_ends_the_lock_and_the_count_of_wrong_passwords(
    run: Run, team_page: AsyncClient, asha: TeamMember
) -> None:
    for _ in range(5):
        await sign_in(team_page, password="wrong")
    assert (await sign_in(team_page)).status_code == 401
    assert (await run("unlock-member", "asha@example.in"))[0] == 0
    assert (await sign_in(team_page)).status_code == 200
    for _ in range(4):
        await sign_in(team_page, password="wrong")
    await run("unlock-member", "asha@example.in")
    for _ in range(4):
        await sign_in(team_page, password="wrong")
    assert (await sign_in(team_page)).status_code == 200


async def test_list_shows_the_state_of_every_account(
    run: Run, db: AsyncSession, passwords: Passwords
) -> None:
    moment = datetime(2026, 12, 30, 20, 45, tzinfo=UTC)
    soon = datetime.now(UTC) + timedelta(minutes=5)
    await add_member(db, passwords, last_sign_in_at=moment)
    await add_member(db, passwords, email="b@example.in", locked_until=soon)
    await add_member(db, passwords, email="c@example.in", is_active=False)
    await add_member(db, passwords, email="d@example.in", password_hash=None)
    _, shown, _ = await run("list-members")
    assert shown.splitlines() == [
        "asha@example.in | Asha Rao | active | last sign-in 2026-12-31 02:15 Indian time",
        "b@example.in | Asha Rao | locked | never signed in",
        "c@example.in | Asha Rao | disabled | never signed in",
        "d@example.in | Asha Rao | no password yet | never signed in",
    ]


@pytest.mark.parametrize(
    ("arguments", "message"),
    [
        (("add-member", "asha@example.in", "Asha Rao"), "already an account"),
        (("add-member", "not-an-email", "R"), "Not valid: email and full_name"),
        (("disable-member", "nobody@example.in"), "no account"),
    ],
)
async def test_impossible_requests_are_explained(
    run: Run, asha: TeamMember, arguments: tuple[str, ...], message: str
) -> None:
    code, shown, log = await run(*arguments)
    assert (code, log) == (1, [])
    assert message in shown


@pytest.mark.parametrize("option", [(), ("--id",)])
def test_arguments_that_do_not_fit_are_not_repeated(
    capsys: pytest.CaptureFixture[str], option: tuple[str, ...]
) -> None:
    """They can be somebody's phone number, and the server keeps the output."""
    with pytest.raises(SystemExit) as end:
        cli.main(["delete-enquiries", *option, "+919000012345"])
    assert end.value.code == 2
    shown = "".join(capsys.readouterr())
    assert "9000012345" not in shown
    assert "Nothing was done" in shown


async def test_delete_shows_all_matches_without_contact_details_first(
    run: Run, db: AsyncSession
) -> None:
    kept = build_enquiry(name="Someone Else", phone="+919000099999", email="else@example.com")
    first = build_enquiry(course="ai-for-kids")
    second = build_enquiry(phone="9000012345", email="other@example.com")
    await save(db, kept, first, second)

    code, shown, log = await run("delete-enquiries", typed=("090000 12345", "no"))
    assert (code, log) == (0, [])
    assert "Nothing was deleted." in shown
    for enquiry in (first, second):
        assert str(enquiry.id) in shown
    assert "M. J. | ai-for-kids | new" in shown
    for personal in ("Meera", "12345", "@example.com", str(kept.id)):
        assert personal not in shown
    assert await count(db, Enquiry) == 3

    _, shown, log = await run("delete-enquiries", typed=("+91 90000 12345", "yes"))
    assert "Deleted: 2" in shown
    assert {event["enquiry_id"] for event in log} == {str(first.id), str(second.id)}
    assert (await db.scalars(select(Enquiry.id))).all() == [kept.id]


async def test_delete_hides_all_input_in_a_terminal(
    run: Run, db: AsyncSession, monkeypatch: pytest.MonkeyPatch
) -> None:
    """The server keeps what a terminal shows, also a number that was pasted twice."""
    monkeypatch.setattr("sys.stdin", SimpleNamespace(isatty=lambda: True))
    await save(db, build_enquiry())
    _, shown, _ = await run("delete-enquiries", typed=("9000012345", "9000012345"))
    assert "Nothing was deleted." in shown
    _, shown, _ = await run("delete-enquiries", typed=("9000012345", "yes"))
    assert "Deleted: 1" in shown


async def test_delete_does_not_need_a_terminal(run: Run, monkeypatch: pytest.MonkeyPatch) -> None:
    """As with `docker compose run -T`. `getpass` would print a warning about it."""
    asked: list[str] = []

    async def ask() -> str:
        monkeypatch.setattr(cli, "getpass", asked.append)
        return cli._ask("Number")

    monkeypatch.setattr("builtins.input", lambda question: f"typed after {question}")
    assert (await ask(), asked) == ("typed after Number: ", [])


async def test_delete_needs_a_clear_yes(run: Run, db: AsyncSession) -> None:
    await save(db, build_enquiry())
    for answer in ("", "y", "yes please"):
        _, shown, log = await run("delete-enquiries", typed=("9000012345", answer))
        assert ("Nothing was deleted." in shown, log) == (True, [])
    code, shown, log = await run("delete-enquiries", typed=("9000012345",))
    assert (code, "in a terminal" in shown, log) == (1, True, [])
    assert await count(db, Enquiry) == 1


async def test_delete_points_out_other_enquiries_of_the_same_person(
    run: Run, db: AsyncSession
) -> None:
    asked = build_enquiry()
    same_email = build_enquiry(phone="+971501234567")
    same_phone = build_enquiry(phone="9000012345", email="other@example.com")
    stranger = build_enquiry(phone="9000099999", email="stranger@example.com")
    await save(db, asked, same_email, same_phone, stranger)

    _, shown, _ = await run("delete-enquiries", typed=("9000012345", "no"))
    included, others = shown.split("the same email or phone number")
    assert [str(row.id) in included for row in (asked, same_phone, same_email)] == [1, 1, 0]
    assert (str(same_email.id) in others, str(stranger.id) in shown) == (True, False)

    _, shown, _ = await run("delete-enquiries", typed=("meera@example.com", "yes"))
    assert ("Deleted: 2" in shown, str(same_phone.id) in shown) == (True, True)
    assert set(await db.scalars(select(Enquiry.id))) == {same_phone.id, stranger.id}


async def test_delete_by_email_or_id_never_guesses(run: Run, db: AsyncSession) -> None:
    enquiry = build_enquiry()
    await save(db, enquiry)
    _, shown, _ = await run("delete-enquiries", typed=("eera@example.com",))
    assert "No enquiry found. Try" in shown
    for too_short in ("12345", "000012345"):
        code, shown, _ = await run("delete-enquiries", typed=(too_short,))
        assert (code, "full email" in shown) == (1, True)
    # Copied from a contact list, with marks that nobody sees.
    pasted = "\u202a Meera@Example.com\u202c"
    assert "Deleted: 1" in (await run("delete-enquiries", typed=(pasted, "yes")))[1]

    again = build_enquiry()
    await save(db, again)
    # After a backup was restored, with the ids from the log.
    _, shown, _ = await run(
        "delete-enquiries", "--id", str(enquiry.id), str(again.id), typed=("yes",)
    )
    assert "Deleted: 1" in shown
    assert await count(db, Enquiry) == 0


async def test_purge_deletes_only_what_is_past_the_period(run: Run, db: AsyncSession) -> None:
    limit = datetime.now(UTC) - timedelta(days=120)
    young = build_enquiry(created_at=limit + timedelta(minutes=5))
    await save(db, young, build_enquiry(created_at=limit - timedelta(minutes=5)))
    code, shown, log = await run("purge-enquiries")
    assert (code, shown.strip()) == (0, "Deleted 1 enquiries older than 120 days.")
    assert [(event["event"], event["count"]) for event in log] == [("enquiries_purged", 1)]
    assert (await db.scalars(select(Enquiry.id))).all() == [young.id]


async def test_command_reports_when_the_database_is_down(
    run: Run, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("DATABASE_URL", "postgresql+asyncpg://app:app@127.0.0.1:1/app_test")
    code, shown, log = await run("purge-enquiries")
    assert (code, log[0]["event"]) == (1, "database_error")
    assert "did not answer" in shown
