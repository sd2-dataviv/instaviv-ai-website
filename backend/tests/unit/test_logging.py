"""Log lines are JSON and never contain the text of an error."""

import io
import json
import logging

from app.core.logging import configure_logging


def test_error_is_logged_with_its_place_but_without_its_text() -> None:
    root = logging.getLogger()
    handlers, level = root.handlers[:], root.level
    stream = io.StringIO()
    configure_logging("INFO", stream)
    try:
        try:
            raise ValueError("Failing row contains (meera@example.com)")
        except ValueError:
            logging.getLogger("uvicorn.error").exception("it_broke", extra={"enquiry_id": 7})
        logging.getLogger("uvicorn.access").info('GET /?email=meera@example.com "200"')
    finally:
        root.handlers[:] = handlers
        root.setLevel(level)
    [line] = stream.getvalue().splitlines()
    event = json.loads(line)
    assert (event["event"], event["level"], event["enquiry_id"]) == ("it_broke", "ERROR", 7)
    assert event["error_class"] == "ValueError"
    assert "test_logging.py" in event["trace"][0]
    assert "meera" not in line
