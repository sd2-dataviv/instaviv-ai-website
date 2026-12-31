"""Commands for the operator: team accounts, and deleting enquiries.

`python -m app.cli --help` lists them. Events go to the log, answers to the terminal.
"""

import argparse
import asyncio
import logging
import sys
from collections.abc import Awaitable, Callable, Sequence
from getpass import getpass
from typing import NoReturn
from uuid import UUID

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.core.database import create_engine, create_session_factory
from app.core.exceptions import DomainError
from app.core.logging import configure_logging, describe_database_error
from app.core.times import in_india, utc_now
from app.models.enquiry import Enquiry
from app.models.team import TeamMember
from app.services.members import MemberService
from app.services.removal import RemovalService

logger = logging.getLogger(__name__)

type Command = Callable[[argparse.Namespace, Settings], None]


def _with_database[Result](
    settings: Settings, work: Callable[[AsyncSession], Awaitable[Result]]
) -> Result:
    """The connection is closed again before the operator is asked anything."""

    async def run() -> Result:
        engine = create_engine(settings)
        try:
            async with create_session_factory(engine)() as db:
                return await work(db)
        finally:
            await engine.dispose()

    return asyncio.run(run())


def _print_link(settings: Settings, token: str) -> None:
    print("Give this link to the member personally. It works once and for 24 hours:")
    print(f"{settings.team_url}/team/password#{token}")


def add_member(arguments: argparse.Namespace, settings: Settings) -> None:
    token = _with_database(
        settings, lambda db: MemberService(db).add(arguments.email, arguments.name)
    )
    _print_link(settings, token)


def reset_password(arguments: argparse.Namespace, settings: Settings) -> None:
    token = _with_database(settings, lambda db: MemberService(db).reset_password(arguments.email))
    _print_link(settings, token)


def list_members(_: argparse.Namespace, settings: Settings) -> None:
    for member in _with_database(settings, lambda db: MemberService(db).all()):
        last = member.last_sign_in_at
        signed_in = f"last sign-in {in_india(last)} Indian time" if last else "never signed in"
        print(f"{member.email} | {member.full_name} | {_state(member)} | {signed_in}")


def _state(member: TeamMember) -> str:
    if not member.is_active:
        return "disabled"
    if member.password_hash is None:
        return "no password yet"
    return "locked" if member.locked_until and member.locked_until > utc_now() else "active"


def disable_member(arguments: argparse.Namespace, settings: Settings) -> None:
    _with_database(settings, lambda db: MemberService(db).disable(arguments.email))
    print("Disabled. All sessions of this member have ended.")


def enable_member(arguments: argparse.Namespace, settings: Settings) -> None:
    _with_database(settings, lambda db: MemberService(db).enable(arguments.email))
    print("Enabled. Use reset-password if the member needs a new password.")


def unlock_member(arguments: argparse.Namespace, settings: Settings) -> None:
    _with_database(settings, lambda db: MemberService(db).unlock(arguments.email))
    print("Unlocked.")


def delete_enquiries(arguments: argparse.Namespace, settings: Settings) -> None:
    """Shows no contact details, because the server keeps the output of this command."""
    if arguments.id:
        found = _with_database(settings, lambda db: RemovalService(db).find_by_ids(arguments.id))
    else:
        contact = _ask("Full phone number or email of the person")
        found = _with_database(settings, lambda db: RemovalService(db).find(contact))
    if not found:
        print(
            "No enquiry found. Try the email address as well, and the number with and without the"
        )
        print("country code.")
        return
    for enquiry in found:
        print(_description(enquiry))
    if related := _with_database(settings, lambda db: RemovalService(db).find_related(found)):
        print("Not included, but with the same email or phone number. Delete them with --id:")
        for enquiry in related:
            print(_description(enquiry))
    if _ask(f"Delete all {len(found)} for good? Type yes").strip().lower() != "yes":
        print("Nothing was deleted.")
        return
    ids = [enquiry.id for enquiry in found]
    print(f"Deleted: {_with_database(settings, lambda db: RemovalService(db).delete(ids))}")


def _ask(question: str) -> str:
    """The server keeps what a terminal in the container repeats. With `-T` there is none."""
    if sys.stdin.isatty():
        return getpass(f"{question} (not shown): ")
    return input(f"{question}: ")


def _description(enquiry: Enquiry) -> str:
    initials = " ".join(f"{word[0]}." for word in enquiry.name.split())
    received = f"{in_india(enquiry.created_at)} Indian time"
    return f"{received} | {initials} | {enquiry.course} | {enquiry.status} | {enquiry.id}"


def purge_enquiries(_: argparse.Namespace, settings: Settings) -> None:
    days = settings.enquiry_retention_days
    count = _with_database(settings, lambda db: RemovalService(db).purge(days))
    print(f"Deleted {count} enquiries older than {days} days.")


class _Parser(argparse.ArgumentParser):
    def error(self, message: str) -> NoReturn:
        """The message can repeat a phone number, and the server keeps what is shown here."""
        self.print_usage(sys.stderr)
        self.exit(2, "These arguments do not fit. Nothing was done. Add --help to see what does.\n")


def _parser() -> argparse.ArgumentParser:
    parser = _Parser(prog="python -m app.cli", description="InstaViv AI commands")
    commands = parser.add_subparsers(required=True, metavar="COMMAND")

    def command(name: str, run: Command, summary: str) -> argparse.ArgumentParser:
        added = commands.add_parser(name, help=summary, description=summary)
        added.set_defaults(run=run)
        return added

    add = command("add-member", add_member, "create an account and print its one-time link")
    add.add_argument("email")
    add.add_argument("name", help="full name in quotes, as colleagues will see it")
    for name, run, summary in (
        ("reset-password", reset_password, "end password and sessions, print a new link"),
        ("disable-member", disable_member, "end all sessions and refuse new ones"),
        ("enable-member", enable_member, "allow a disabled member to sign in again"),
        ("unlock-member", unlock_member, "end the lock after five wrong passwords"),
    ):
        command(name, run, summary).add_argument("email")
    command("list-members", list_members, "show all accounts")
    delete = command("delete-enquiries", delete_enquiries, "delete all enquiries of one person")
    delete.add_argument("--id", type=UUID, nargs="+", help="these enquiries, instead of a person")
    command("purge-enquiries", purge_enquiries, "delete enquiries past the retention period")
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    arguments = _parser().parse_args(argv)
    settings = Settings()
    configure_logging(settings.log_level, sys.stderr)
    try:
        arguments.run(arguments, settings)
    except DomainError as error:
        print(error.message, file=sys.stderr)
        return 1
    except (SQLAlchemyError, OSError) as error:
        logger.error("database_error", extra=describe_database_error(error))
        print("The database reported this error or did not answer.", file=sys.stderr)
        return 1
    except EOFError:
        print("This command asks questions. Please run it in a terminal.", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
