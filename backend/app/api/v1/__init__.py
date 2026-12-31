"""Version 1 of the API."""

from fastapi import APIRouter

from app.api.v1 import enquiries, passwords, sessions

router = APIRouter(prefix="/api/v1")
router.include_router(enquiries.router)
router.include_router(sessions.router)
router.include_router(passwords.router)
