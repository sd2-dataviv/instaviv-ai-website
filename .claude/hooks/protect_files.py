#!/usr/bin/env python3
"""PreToolUse hook: block Claude from writing to files that must not be hand-edited.

Blocked:
  * real environment files (.env, .env.local, .env.production, ...);
    .env.example / .env.sample / .env.template are allowed
  * private keys, keystores and credential files (*.pem, *.key, *.p12, id_rsa, .npmrc, kubeconfig,
    cloud CLI credentials, Terraform state/vars, ...) and anything under secrets/, .ssh/, .aws/, ...
    (checked on both the given path and its symlink-resolved target; case-insensitive)
  * project paths that are symlinks resolving outside the project
  * dependency lockfiles (regenerate them with the package manager instead)
  * Alembic migrations that already exist on the main branch (fix forward with a new migration)
  * anything inside .git/

Exit code 2 blocks the tool call and shows stderr to Claude. Exit 0 allows it.
Set CLAUDE_ALLOW_PROTECTED_EDIT=1 in the environment to bypass
(for deliberate, human-approved edits).
"""

from __future__ import annotations

import fnmatch
import json
import os
import subprocess
import sys
from collections.abc import Mapping
from pathlib import Path, PurePosixPath

ENV_ALLOWED_SUFFIXES = {".example", ".sample", ".template"}
LOCKFILES = {
    "package-lock.json",
    "pnpm-lock.yaml",
    "yarn.lock",
    "bun.lockb",
    "uv.lock",
    "poetry.lock",
    "Pipfile.lock",
}
MAIN_REFS = ("origin/main", "main", "origin/master", "master")


def block(reason: str) -> None:
    sys.stderr.write(f"Blocked by .claude/hooks/protect_files.py: {reason}\n")
    sys.exit(2)


# Secret patterns. SINGLE SOURCE OF TRUTH: .gitignore and permissions.deny in .claude/settings.json
# must cover the same set; scripts/validate.py checks all three layers against these constants.
#
# Private keys / keystores / secret-bearing state. Public material (.crt, .cer, .csr, *.pub) is
# deliberately NOT blocked: certificates and CA bundles are legitimately committed. .der is
# included because it is commonly used for DER-encoded private keys.
SECRET_SUFFIXES = {
    ".pem",
    ".key",
    ".der",
    ".p12",
    ".pfx",
    ".jks",
    ".keystore",
    ".kdbx",
    ".ovpn",
    ".tfvars",  # Terraform variables usually hold credentials (*.tfvars.example stays allowed)
    ".tfstate",  # Terraform state stores secrets in plain text
    ".tfstate.backup",
}
SECRET_PREFIXES = ("id_rsa", "id_dsa", "id_ecdsa", "id_ed25519")  # SSH private keys (*.pub allowed)
SECRET_GLOBS = ("service-account*.json",)  # cloud service-account key files
SECRET_NAMES = {
    ".npmrc",
    ".pypirc",
    ".netrc",
    ".pgpass",
    ".my.cnf",
    ".htpasswd",
    ".git-credentials",
    ".dockercfg",
    ".boto",
    ".s3cfg",
    "kubeconfig",
    "credentials.json",
    "application_default_credentials.json",  # Google Cloud ADC
}
# Directories whose contents are credentials (cloud CLIs, SSH, kube, generic secrets folders).
SECRET_DIRS = {"secrets", ".secrets", ".ssh", ".aws", ".azure", ".kube", ".gnupg"}
SECRET_PATH_SUFFIXES = (".docker/config.json",)
# Typical real env files (all blocked by is_secret_env_file); used by validate.py for checks.
COMMON_ENV_FILES = (
    ".env",
    ".env.local",
    ".env.development",
    ".env.production",
    ".env.staging",
    ".env.test",
)


def is_secret_env_file(name: str) -> bool:
    name = name.lower()
    if name == ".env":
        return True
    if name.startswith(".env."):
        return not any(name.endswith(suffix) for suffix in ENV_ALLOWED_SUFFIXES)
    return False


def secret_reason(path: PurePosixPath) -> str | None:
    """Return why `path` looks like a secrets file, or None."""
    name = path.name.lower()
    if is_secret_env_file(name):
        return (
            f"'{path}' is a real environment/secrets file. Edit .env.example to document "
            "variables; ask the user to set real values themselves."
        )
    if name.endswith(".pub"):
        return None  # public keys are safe to write
    if (
        name in SECRET_NAMES
        or name.startswith(SECRET_PREFIXES)
        or any(fnmatch.fnmatchcase(name, g) for g in SECRET_GLOBS)
        or any(name.endswith(s) for s in SECRET_SUFFIXES)
        or any(part.lower() in SECRET_DIRS for part in path.parts[:-1])
        or path.as_posix().lower().endswith(SECRET_PATH_SUFFIXES)
    ):
        return (
            f"'{path}' looks like a key, certificate or credentials file. Secrets must not be "
            "written by Claude; ask the user to create or rotate it themselves."
        )
    return None


def git(project_dir: Path, *args: str) -> subprocess.CompletedProcess[str]:
    # Fixed argv (no shell) built from constants and repo paths: not untrusted input.
    return subprocess.run(  # noqa: S603
        ["git", *args],  # noqa: S607
        cwd=project_dir,
        stdin=subprocess.DEVNULL,  # git never needs input here; don't inherit the hook's stdin
        capture_output=True,
        text=True,
        timeout=10,
        check=False,
    )


def migration_exists_on_main(project_dir: Path, rel_path: str) -> bool:
    """True if the file exists on the main branch (or, without a main ref, in HEAD)."""
    try:
        for ref in MAIN_REFS:
            if git(project_dir, "rev-parse", "--verify", "--quiet", ref).returncode == 0:
                return git(project_dir, "cat-file", "-e", f"{ref}:{rel_path}").returncode == 0
        return git(project_dir, "cat-file", "-e", f"HEAD:{rel_path}").returncode == 0
    except (OSError, subprocess.SubprocessError):
        return False  # git unavailable: don't block on uncertainty


def normalize(raw: str) -> str:
    """On Windows, convert MSYS/Git-Bash paths (/c/Users/...) to C:/Users/..."""
    if os.name == "nt" and len(raw) > 2 and raw[0] == "/" and raw[1].isalpha() and raw[2] == "/":
        return f"{raw[1].upper()}:{raw[2:]}"
    return raw


def check(payload: dict[str, object], env: Mapping[str, str] | None = None) -> str | None:
    """Decide on one hook payload. Returns the reason to block, or None to allow.

    Pure apart from filesystem lookups (resolve/exists) and the git query for migrations, so it
    can be tested in-process; main() only adds stdin/stdout/exit-code handling.
    """
    env = os.environ if env is None else env
    if env.get("CLAUDE_ALLOW_PROTECTED_EDIT") == "1":
        return None
    tool_input = payload.get("tool_input") or {}
    if not isinstance(tool_input, dict):
        return None
    raw_path = tool_input.get("file_path") or tool_input.get("notebook_path")
    if not raw_path or not isinstance(raw_path, str):
        return None

    cwd = payload.get("cwd")
    project_dir = Path(
        normalize(
            env.get("CLAUDE_PROJECT_DIR") or (cwd if isinstance(cwd, str) else "") or os.getcwd()
        )
    ).resolve()
    given = Path(normalize(raw_path))
    if not given.is_absolute():
        given = project_dir / given
    # resolve() follows symlinks, so a harmless-looking link to .env (or a link that escapes the
    # project) is judged by its real target. The given path is checked too.
    target = given.resolve()

    def relative(p: Path) -> PurePosixPath:
        try:
            return PurePosixPath(p.relative_to(project_dir).as_posix())
        except ValueError:
            return PurePosixPath(p.as_posix())  # outside the project: still check name rules

    rel = relative(target)
    name = rel.name

    # A path that looks like it is inside the project but resolves outside it (symlink escape).
    # Paths that are plainly outside the project are left to Claude Code's own permission checks.
    lexical = Path(os.path.normpath(given))
    if lexical.is_relative_to(project_dir) and not target.is_relative_to(project_dir):
        return (
            f"'{relative(lexical)}' is a symlink that resolves outside the project ({target}). "
            "Edit the real file only if the user explicitly asks."
        )

    if ".git" in rel.parts or ".git" in relative(given).parts:
        return "files inside .git/ must never be edited directly."

    for candidate in (relative(given), rel):
        reason = secret_reason(candidate)
        if reason:
            return reason

    if name in LOCKFILES:
        return (
            f"'{name}' is a lockfile. Change dependencies with the package manager "
            "(uv add / npm install) so the lockfile is regenerated, not edited by hand."
        )

    parts = rel.parts
    if (
        "alembic" in parts
        and "versions" in parts
        and name.endswith(".py")
        and target.exists()
        and migration_exists_on_main(project_dir, rel.as_posix())
    ):
        return (
            f"'{rel}' is a migration that already exists on the main branch. Never edit "
            "applied migrations - create a new one with the db-migration skill."
        )
    return None


def main() -> None:
    try:
        payload = json.load(sys.stdin)
    except (json.JSONDecodeError, ValueError):
        sys.exit(0)  # not our concern; never break the session on malformed input
    if not isinstance(payload, dict):
        sys.exit(0)
    reason = check(payload)
    if reason:
        block(reason)
    sys.exit(0)


if __name__ == "__main__":
    main()
