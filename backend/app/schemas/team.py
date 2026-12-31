"""What the sign-in endpoints accept and return."""

from typing import Annotated

from pydantic import AfterValidator, BaseModel, BeforeValidator, ConfigDict, Field, SecretStr

from app.schemas.text import clean_line


def _is_text(value: SecretStr) -> SecretStr:
    """JSON can contain halves of characters. They cannot be hashed (a `UnicodeEncodeError`)."""
    value.get_secret_value().encode()
    return value


Secret = Annotated[SecretStr, AfterValidator(_is_text)]


class SignIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: Annotated[str, BeforeValidator(clean_line), Field(min_length=1, max_length=254)]
    password: Annotated[Secret, Field(min_length=1, max_length=200)]


class PasswordChoice(BaseModel):
    model_config = ConfigDict(extra="forbid")

    token: Annotated[Secret, Field(min_length=1, max_length=200)]
    password: Annotated[Secret, Field(min_length=12, max_length=200)]


class TeamMemberRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    full_name: str
    email: str
