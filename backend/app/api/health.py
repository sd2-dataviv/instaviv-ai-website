"""For the container, the deployment and the uptime monitor."""

from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel
from sqlalchemy import select

from app.api.errors import errors
from app.core.deps import Database
from app.models.enquiry import Enquiry

router = APIRouter(tags=["health"])


class Health(BaseModel):
    status: Literal["ok"] = "ok"


@router.get("/health", summary="The API runs")
async def health() -> Health:
    return Health()


@router.get("/ready", summary="The API runs and can use the database", responses=errors())
async def ready(db: Database) -> Health:
    # Asks for every column and no row, so it also fails when an update forgot the migration.
    await db.execute(select(Enquiry).limit(0))
    return Health()
