"""Closed sets of values. The database checks them, and the website gets them as types."""

from enum import StrEnum


class Course(StrEnum):
    KIDS = "ai-for-kids"
    BEGINNER = "ai-beginner"
    INTERMEDIATE = "ai-intermediate"
    ADVANCED = "ai-advanced"
    ADULTS = "ai-for-adults"
    NOT_SURE = "not-sure"


class PreferredLanguage(StrEnum):
    ENGLISH = "en"
    HINDI = "hi"
    OTHER = "other"


class EnquiryStatus(StrEnum):
    NEW = "new"
    CONTACTED = "contacted"
    ENROLLED = "enrolled"
    CLOSED = "closed"
