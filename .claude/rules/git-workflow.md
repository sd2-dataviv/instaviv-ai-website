# Git workflow

- Never commit or push unless asked. Never force-push shared branches; never rewrite `main`.
- Branch from `main`: `feat/<short-desc>`, `fix/<short-desc>`, `chore/...`, `refactor/...`, `docs/...`.
- Conventional Commits: `type(scope): summary` in the imperative, ≤72 chars — e.g. `feat(api): add project archiving`, `fix(auth): reject expired refresh tokens`. Body explains *why* when not obvious.
- Small, focused commits and PRs (aim for < 400 changed lines). Separate refactors from behaviour changes.
- Never commit secrets, `.env` files, local databases, build output, or large binaries. Check `git status`/`git diff --staged` before committing.
- Don't bypass hooks (`--no-verify`) or CI. If pre-commit fails, fix the cause.
- PR descriptions follow `.github/pull_request_template.md`: what and why, how it was tested (commands + results), screenshots for UI, migrations, risks/rollback.
- A PR is mergeable only when CI is green and review findings are resolved.
