---
name: write-adr
description: Record a significant architectural or technical decision as the next numbered Architecture Decision Record in docs/adr/ — context, options considered, decision, consequences. Use when choosing or changing a dependency, framework, pattern, data model approach, infrastructure, or anything costly to reverse, or when a reviewer flags "needs an ADR".
---

# Write an ADR

1. List existing ADRs: `docs/adr/`. The next number is the highest `NNNN` + 1, zero-padded to 4 digits. Check whether an existing ADR already covers the topic — if this decision changes it, the new ADR **supersedes** it (update the old one's status to `Superseded by NNNN`).
2. Gather context: the problem, constraints (requirements, team skills, cost, timeline, compliance), and the forces in tension. Ask the user for missing business constraints.
3. Consider 2–3 realistic options. For each: short description, pros, cons. Don't pad with strawmen.
4. Copy `docs/adr/0000-template.md` to `docs/adr/NNNN-<kebab-case-title>.md` and fill it in. Status starts as `Proposed` unless the user has already decided (`Accepted`).
5. Keep it short (one page). Focus on *why*, so a future reader understands the trade-off.
6. If the decision changes the architecture, update `docs/ARCHITECTURE.md` and link the ADR from it.
7. Tell the user the file path and summarize the decision in two sentences.
