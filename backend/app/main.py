"""What the server starts: `uvicorn app.main:app`."""

from app.factory import create_app

app = create_app()
