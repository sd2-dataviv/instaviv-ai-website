---
name: systematic-debug
description: Disciplined debugging workflow — reproduce, gather evidence, isolate, form and test hypotheses, fix the root cause, add a regression test, and verify. Use when investigating a bug, failing test, error report, performance regression, or unexpected behaviour, instead of guessing at fixes.
---

# Systematic debugging

Don't change code until you can explain the cause. Avoid shotgun fixes.

## 1. Define the problem
- Expected vs actual behaviour, exact error message/stack trace, where it happens (env, endpoint, page, user role), since when, how often.
- Check recent changes: `git log --oneline -20`, `git diff main...HEAD`, recently merged migrations or dependency bumps.

## 2. Reproduce
- Find the smallest reliable reproduction: a failing test is best (`uv run pytest path -k name -x -vv` / `npm test -- name`), otherwise a curl/HTTP request or a scripted UI step.
- If it cannot be reproduced, gather more evidence (logs with `request_id`, inputs, data state, timing) before proceeding — and say so.

## 3. Gather evidence
- Read the full stack trace from the bottom frame of *our* code upward. Read the code paths involved end to end.
- Check logs (`docker compose logs api --since 10m`), DB state, network responses (browser devtools / `curl -v`), config and environment variables (names, not secret values).
- For performance: measure first (timing logs, `EXPLAIN ANALYZE`, SQL echo to count queries, React Profiler).

## 4. Isolate & hypothesize
- List candidate causes ranked by likelihood. For each, define an observation that would confirm or refute it.
- Narrow the search: binary search through the code path, `git bisect` for regressions, minimise inputs, toggle one variable at a time.
- Add temporary targeted logging/assertions if needed — remove them afterwards.

## 5. Fix the root cause
- Write (or keep) the failing regression test first.
- Fix the cause, not the symptom: no broad `try/except`, no retries masking logic errors, no special-casing the failing input.
- Check for the same bug pattern elsewhere (`grep` for similar code) and mention other occurrences.

## 6. Verify
- The regression test now passes; it failed before the fix.
- Run the relevant full suites, lint and type checks.
- Re-run the original reproduction.

## 7. Report
```
Root cause: <one paragraph — what was wrong and why it happened>
Fix: <what changed, files>
Evidence: <failing→passing test, commands and results>
Other occurrences / follow-ups: <...>
```
