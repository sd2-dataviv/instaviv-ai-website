"""Passwords and tokens."""

from random import Random
from string import ascii_letters, digits, punctuation

import pytest
from argon2 import PasswordHasher

from app.core.security import Passwords, hash_token, is_easy_to_guess, new_token


async def test_password_matches_only_its_own_hash() -> None:
    passwords = Passwords()
    stored = await passwords.hash("a password for tests")
    assert stored.startswith("$argon2id$")
    assert await passwords.matches("a password for tests", stored)
    assert not await passwords.matches("another password", stored)
    assert not await passwords.matches("a password for tests", None)
    assert not await passwords.matches("a password for tests", "damaged")


async def test_password_works_however_the_keyboard_writes_a_letter() -> None:
    passwords = Passwords(PasswordHasher(time_cost=1, memory_cost=8, parallelism=1))
    stored = await passwords.hash("caf\u00e9 caf\u00e9 caf\u00e9")
    assert await passwords.matches("cafe\u0301 cafe\u0301 cafe\u0301", stored)


def test_tokens_are_long_and_random() -> None:
    assert len({new_token() for _ in range(100)}) == 100
    assert len(new_token()) >= 43
    assert len(hash_token("x")) == 64


@pytest.mark.parametrize(
    "password",
    [
        "Instaviv@123",
        "DataViv@2026!",
        "DatavivTechnologies",
        "DatavivTech@2026",
        "Password@2026",
        "Asha@Rao#2026",
        "asha.rao.asha.rao",
        "123456789012",
        "aaaaaaaaaaaaaaaa",
        "qwertyuiop12",
        "\uff29nstaviv@123",
        "iloveyou12345",
        "sunshine sunshine",
        "1qaz2wsx3edc",
        "1q2w3e4r5t6y",
        "asdfghjkl123",
    ],
)
def test_first_guesses_are_recognised(password: str) -> None:
    assert is_easy_to_guess(password, "Asha Rao", "asha.rao@example.in")


@pytest.mark.parametrize(
    "password",
    ["four random words here", "नीला हाथी नाचता है", "k7#Vq9!tLw2x", "my cat Asha eats mangoes"],
)
def test_other_passwords_are_not(password: str) -> None:
    assert not is_easy_to_guess(password, "Asha Rao", "asha.rao@example.in")


@pytest.mark.parametrize(
    "characters", [ascii_letters + digits, ascii_letters + digits + punctuation]
)
def test_passwords_from_a_password_manager_are_hardly_ever_refused(characters: str) -> None:
    """Also with the shortest length that we accept."""
    chance = Random(1)  # noqa: S311 - always the same passwords, so that the result is too
    made_up = ("".join(chance.choices(characters, k=12)) for _ in range(5000))
    assert sum(is_easy_to_guess(password) for password in made_up) < 100
