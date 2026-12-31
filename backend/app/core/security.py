"""Passwords and random tokens."""

import asyncio
import hashlib
import re
import secrets
import unicodedata
from itertools import pairwise

from argon2 import PasswordHasher
from argon2.exceptions import Argon2Error, InvalidHashError

# Somebody would start with these, and with the name and address of the member: our own names, the
# words that many people use, and rows of keys.
_FIRST_GUESSES = {
    *(
        "instaviv",
        "dataviv",
        "technologies",
        "tech",
        "team",
        "india",
        "admin",
        "password",
        "welcome",
        "iloveyou",
        "sunshine",
    ),
    *("qwerty", "asdfgh", "1qaz2wsx", "1q2w3e4r"),
}


def new_token() -> str:
    """256 random bits, for sessions and one-time links."""
    return secrets.token_urlsafe(32)


def hash_token(token: str) -> str:
    """Only this is stored. A fast hash is enough here, because nobody can guess the token."""
    return hashlib.sha256(token.encode()).hexdigest()


class Passwords:
    """Argon2id in worker threads, two at a time, because each run needs 64 MB of memory."""

    def __init__(self, hasher: PasswordHasher | None = None) -> None:
        self._hasher = hasher or PasswordHasher()
        self._slots = asyncio.Semaphore(2)
        # Checked when there is no password, so that every answer takes about the same time.
        self._decoy = self._hasher.hash(new_token())

    async def hash(self, password: str) -> str:
        async with self._slots:
            return await asyncio.to_thread(self._hasher.hash, _same_spelling(password))

    async def matches(self, password: str, password_hash: str | None) -> bool:
        async with self._slots:
            matches = await asyncio.to_thread(
                self._verify, _same_spelling(password), password_hash or self._decoy
            )
        return matches and password_hash is not None

    def _verify(self, password: str, password_hash: str) -> bool:
        try:
            return self._hasher.verify(password_hash, password)
        except (Argon2Error, InvalidHashError):
            return False


def is_easy_to_guess(password: str, *personal: str) -> bool:
    """Counts the steps from one character to the next that nobody can foresee.

    Known words do not count, and neither do repetitions and rows such as 1234. `Instaviv@123`
    has one such step left, twelve random characters nearly always have eight or more.
    """
    own = {word for text in personal for word in re.split(r"[\W\d_]+", text.casefold())}
    known = _FIRST_GUESSES | {word for word in own if len(word) > 2}
    longest_first = sorted(map(re.escape, known), key=len, reverse=True)
    rest = re.sub("|".join(longest_first), "", _same_spelling(password).casefold())
    return len({(a, b) for a, b in pairwise(rest) if abs(ord(a) - ord(b)) > 1}) < 8


def _same_spelling(password: str) -> str:
    """Keyboards write the same letter in different ways, for example in Hindi."""
    return unicodedata.normalize("NFKC", password)
