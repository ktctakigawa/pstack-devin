---
name: setup-pstack
description: Show and optionally configure the Devin worker profiles or child modes pstack uses per role. Use for /setup-pstack, "configure pstack models", "pstack budget", or changing pstack's worker choices. Basic use needs no setup.
---

# Setup pstack

Use Devin's available workers and model settings. This skill is optional: ordinary pstack workflows use the defaults in [Worker selection](../poteto-mode/SKILL.md#worker-selection).

## 1. Inspect the current environment

Read the [Devin adapter](../../docs/harness/devin.md) and the shared worker-selection rules. Inspect the profiles and tools actually available in this session. In the CLI, use the installed help and `devin models` when available to confirm model availability; a model in that list is not automatically a subagent profile.

Local `run_subagent` takes a profile. Read a custom profile's `model:` to identify its pinned model. `subagent_general` inherits the parent; `subagent_explore` and unpinned custom profiles use the host's default subagent model. If the effective model is unknown, say so. Cloud uses the modes its native child-session tool exposes and does not load plugin `agents/` definitions.

## 2. Resolve the roles

Honor host-managed role settings first. Otherwise read `~/.config/devin/pstack-models.md` if it already exists. Missing preferences use the shared defaults; do not create a file just to make setup appear complete.

Use these role names:

- `feature, refactoring`, `bug-fix`, `perf-issue`, `hillclimb`, `judgment and prose`: direct implementation or judgment delegates.
- `swarm workers`: mechanical work, parallel tasks, and verification.
- `arena runners`, `interrogate reviewers`: lists of independent candidate or reviewer profiles.
- `arena cross-judge pool`: ordered candidates for a judge from a different vendor than the parent.

Show the effective profile or mode, known model, and any fallback for each requested role. Validate each entry against this host. In Local, `auto` and `inherit-parent` resolve to `subagent_general`. In Cloud they mean inherit the parent without a mode override. A list of profiles using one model is not a multi-model panel.

## 3. Apply only requested preferences

If the user only asked to inspect setup, report the mapping and stop. If they requested a change, use their specified choices and ask only for missing choices that affect the result. Honor the host's settings and permissions.

Prefer profiles that already exist. When the user explicitly requests a model that has no profile, the native Local option is a custom profile in `.devin/agents/` or `~/.config/devin/agents/` with a verified `model:`. Show the intended scope and definition before writing if it was not specified. Never edit an installed plugin cache. After a change, verify that Devin actually exposes the profile before selecting it; if it requires a new session, report that instead of claiming it is active.

When persistence is requested and the host does not own these settings, update only the selected `role: profile-or-mode` lines in `~/.config/devin/pstack-models.md`, preserving unrelated entries. This is a preferences file read by pstack skills, not a native Devin config or a model router. Panel values are comma-separated profile or mode names. Do not store credentials or unsupported model IDs, and do not change global model settings merely to route one role.

If writing is unavailable, keep a session-only mapping and say it was not saved. Do not provision external services or ask for API credentials as a setup fallback.

## 4. Report

State the effective mappings, what was changed, whether it is active or needs a new session, and any model-diversity limitation. Do not claim that persistence or a changed setting proves a worker has run successfully.
