"""Cleans what people type or paste, so that nothing they cannot see causes a rejection."""

import unicodedata

# Some Hindi words are typed with these two invisible joiners, so names keep them.
JOINERS = "\u200c\u200d"


def _visible(value: str, keep: str = "") -> str:
    """Single plain spaces, no control or formatting characters, one spelling per letter."""
    text = "".join(
        character
        for character in " ".join(value.split())
        if character in keep or unicodedata.category(character) not in {"Cc", "Cf", "Cs"}
    )
    # Again, because a hidden character can stand between two spaces.
    return unicodedata.normalize("NFC", " ".join(text.split()))


def clean_name(value: object) -> object:
    return _visible(value, keep=JOINERS) if isinstance(value, str) else value


def clean_line(value: object) -> object:
    """For numbers and addresses, which are often pasted with hidden direction marks."""
    return _visible(value) if isinstance(value, str) else value
