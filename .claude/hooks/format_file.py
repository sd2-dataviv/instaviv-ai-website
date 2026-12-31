#!/usr/bin/env python3
"""PostToolUse hook: auto-format a file Claude just wrote or edited.

  * .py -> ruff check --fix + ruff format
          (ruff on PATH, or `uv run ruff` in backend/)
  * .ts .tsx .js .jsx .mjs .cjs .css .scss .json .md under frontend/
       -> prettier from frontend/node_modules

Tools that are not installed are skipped silently. Exit codes:
  0 - formatted (or nothing to do)
  2 - remaining lint/format problems; for PostToolUse this does not undo the edit, it feeds stderr
      back to Claude so it can fix them in its next step.
"""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

PRETTIER_EXTS = {".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".css", ".scss", ".json", ".md"}
TIMEOUT_S = 30


def run(cmd: list[str], cwd: Path) -> subprocess.CompletedProcess[str] | None:
    try:
        # Fixed argv (no shell) from local tool paths: not untrusted input.
        return subprocess.run(  # noqa: S603
            cmd, cwd=cwd, capture_output=True, text=True, timeout=TIMEOUT_S, check=False
        )
    except (OSError, subprocess.SubprocessError):
        return None


def ruff_cmd(project_dir: Path) -> tuple[list[str], Path] | None:
    backend = project_dir / "backend"
    if shutil.which("uv") and (backend / "pyproject.toml").exists():
        return ["uv", "run", "--quiet", "ruff"], backend
    exe = shutil.which("ruff")
    if exe:
        return [exe], backend if backend.exists() else project_dir
    return None


def prettier_cmd(project_dir: Path) -> tuple[list[str], Path] | None:
    """Run the project's Prettier through node directly (no .cmd/.ps1 shims, same on every OS)."""
    frontend = project_dir / "frontend"
    script = frontend / "node_modules" / "prettier" / "bin" / "prettier.cjs"
    node = shutil.which("node")
    if script.exists() and node:
        return [node, str(script)], frontend
    return None


def report(tool: str, path: Path, proc: subprocess.CompletedProcess[str] | None) -> bool:
    """Print remaining problems to stderr; return True if there were any."""
    if proc is None:
        sys.stderr.write(f"[format hook] could not run {tool} on {path} (launch failed/timeout)\n")
        return True
    if proc.returncode != 0:
        output = (proc.stdout or proc.stderr or "").strip()[-1500:]
        sys.stderr.write(f"[format hook] {tool} reported issues in {path}:\n{output}\n")
        return True
    return False


def normalize(raw: str) -> str:
    """On Windows, convert MSYS/Git-Bash paths (/c/Users/...) to C:/Users/..."""
    if os.name == "nt" and len(raw) > 2 and raw[0] == "/" and raw[1].isalpha() and raw[2] == "/":
        return f"{raw[1].upper()}:{raw[2:]}"
    return raw


def main() -> None:
    try:
        payload = json.load(sys.stdin)
    except (json.JSONDecodeError, ValueError):
        sys.exit(0)

    tool_input = payload.get("tool_input") or {}
    raw_path = tool_input.get("file_path")
    if not raw_path:
        sys.exit(0)

    project_dir = Path(
        normalize(os.environ.get("CLAUDE_PROJECT_DIR") or payload.get("cwd") or os.getcwd())
    ).resolve()
    path = Path(normalize(raw_path))
    if not path.is_absolute():
        path = project_dir / path
    if not path.is_file():
        sys.exit(0)

    suffix = path.suffix.lower()
    problems = False

    if suffix == ".py":
        found = ruff_cmd(project_dir)
        if found:
            base, cwd = found
            # Safe lint fixes first (they can leave formatting debris), then format, then a final
            # check so reported line numbers match the file Claude will see.
            run([*base, "check", "--fix", "--quiet", str(path)], cwd)
            run([*base, "format", "--quiet", str(path)], cwd)
            final = run([*base, "check", "--quiet", "--output-format", "concise", str(path)], cwd)
            problems = report("ruff check", path, final)

    elif suffix in PRETTIER_EXTS and "frontend" in path.resolve().parts:
        found = prettier_cmd(project_dir)
        if found:
            base, cwd = found
            proc = run([*base, "--write", "--log-level", "warn", str(path)], cwd)
            problems = report("prettier", path, proc)

    sys.exit(2 if problems else 0)


if __name__ == "__main__":
    main()
