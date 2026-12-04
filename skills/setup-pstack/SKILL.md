---
name: setup-pstack
description: Configure pstack's per-role models, reasoning budget, and fast variants with Devin's native worker profiles. Use for /setup-pstack, "configure pstack models", "match Cursor's models", "pstack budget", or changing pstack's worker choices. Basic use needs no setup.
---

# Setup pstack

Use Devin's available workers and model settings. This skill is optional: ordinary pstack workflows use the defaults in [Worker selection](../poteto-mode/SKILL.md#worker-selection).

## 1. Inspect the current environment

Read the [Devin adapter](../../docs/harness/devin.md) and the shared worker-selection rules. Inspect the profiles and tools actually available in this session. In the CLI, run `devin models list --format json`, or use the installed native model list if that command is unavailable. Record allowed model identifiers, families, and known vendors; do not assume a JSON schema or invent identifiers. A model in that list is not automatically a subagent profile, and an installed profile does not prove its model is allowed.

Local `run_subagent` takes a profile. Read a custom profile's `model:` to identify its pinned model. `subagent_general` inherits the parent; `subagent_explore` and unpinned custom profiles use the host's default subagent model. If the effective model is unknown, say so. Cloud uses the modes its native child-session tool exposes and does not load plugin `agents/` definitions.

## 2. Resolve the roles

Honor host-managed role settings first. Otherwise read `~/.config/devin/pstack-models.md` if it already exists. Missing preferences use the shared defaults; do not create a file just to make setup appear complete.

Use these role names:

- `feature, refactoring`, `bug-fix`, `perf-issue`, `hillclimb`, `judgment and prose`: direct implementation or judgment delegates.
- `swarm workers`: mechanical work, parallel tasks, and verification.
- `arena runners`, `interrogate reviewers`: lists of independent candidate or reviewer profiles.
- `arena cross-judge pool`: ordered candidates for a judge from a different vendor than the parent.

Show the effective profile or mode, configured model/alias, resolved model if known, vendor, and any fallback for each requested role. Validate each entry against this host. In Local, `auto` and `inherit-parent` resolve to `subagent_general`. In Cloud they mean inherit the parent without a mode override. Each panel entry creates one worker, including duplicates and aliases; the cross-judge pool creates only one eligible judge. A list of profiles using one model is not a multi-model panel.

### Match Cursor's reasoning budget and fast variants (Local)

When asked to match Cursor's model choices, start from the following large-budget targets for the requested roles. An explicit full Cursor match selects this mapping; a budget or speed change alone keeps the current role assignments, family versions and panel order. Fable and Opus share the same vendor. Preserve choices outside the request.

| Role | Model and effort at `large` |
| --- | --- |
| `feature, refactoring`, `bug-fix`, `perf-issue`, `hillclimb`, `judgment and prose` | Opus 5.5 `xhigh` fast |
| `swarm workers` | Opus 5.5 `high` fast |
| `arena runners`, `interrogate reviewers` | Fable 5.2 `high` standard, Opus 5.5 `high` fast, Gemini 4 Neon `xhigh` standard |
| `arena cross-judge pool` | Opus 5.5 `high` fast, Gemini 4 Neon `xhigh` standard |

When asked to match Cursor, default to `large` if no budget is specified. Use `large` for the table's targets, `medium` for one step down, and `small` for two steps down on `xhigh → high → medium → low`, stopping at `low`. Compute each seat from the table on every Cursor-matching run, including when reapplying a budget. A budget-only request for the current assignments targets `xhigh`, `high`, or `medium` respectively unless the user supplies a per-role effort. A speed-only change keeps the configured effort; an effort-only change keeps the configured speed. For an alias or profile with unknown effective effort or speed, resolve it from the host or ask for the missing choice. Keep `auto` and `inherit-parent` unless the user chooses a pinned model.

Select each variant from the live catalog by model family and version, effort, and speed tier. Pin its complete Devin identifier in the profile's `model:`. For example, Devin lists Opus 5.5 XHigh Fast as `claude-opus-5-5-xhigh-fast` and GPT-6.2 Sol XHigh Fast as `gpt-6-2-sol-xhigh-priority`. Other families may use a different identifier or have no Fast tier. Use the catalog's label and exact identifier; do not synthesize suffixes, add profile fields for effort or speed, or call the session-wide `/fast` command.

If the target effort is unavailable, propose the highest available effort at or below it in the same model family/version and speed tier. If none exists, mark the entry as needing a choice. Report every deviation and get confirmation before saving a lower effort, a different model, or a different speed tier. Show the resolved effort, speed tier, and any catalog usage-rate difference for the proposed profiles before saving. Honor requests for an exact match by leaving unavailable entries unresolved.

In Cloud, use only the modes exposed by the child-session tool. The Local profile mapping and its budget ladder apply only to Local.

## 3. Apply only requested preferences

If the user only asked to inspect setup, report the mapping and stop. If they requested a change, use their specified choices and ask only for missing choices that affect the result. Honor the host's settings and permissions.

Reuse a suitable bundled or existing profile when it has the selected model. A request to configure role models, including matching Cursor's mix, also covers creating the missing native Local profiles needed for those choices. Write a Markdown profile under `.devin/agents/` for a requested project scope or `~/.config/devin/agents/` for user scope, with a unique `name:`, a task-specific `description:`, and `model:` set to the verified identifier. Default persistent pstack preferences and their profiles to user scope. Put the same worker-brief requirements as the bundled model profiles in its body. Use exact identifiers when the user needs reproducible versions; the bundled aliases follow the latest family versions. Do not grant extra permissions, enable nesting, edit the installed plugin cache, or replace an unrelated profile. Report the selected scope and definitions.

After creating or changing a profile, verify that Devin exposes it before selecting it. If a new session is needed, report the configuration as saved but not active. Report configuration-only checks separately from any live worker run.

When persistence is requested and the host does not own these settings, update only the selected `role: profile-or-mode` lines in `~/.config/devin/pstack-models.md`, preserving unrelated entries. This is a preferences file read by pstack skills, not a native Devin config or a model router. Panel values are comma-separated profile or mode names. Save profile identifiers, not raw model identifiers, in Local role lines. Keep project-only profiles in a host-managed project mapping or a session-only mapping, not in this global file. Do not store credentials or unsupported model IDs, and do not change global model settings merely to route one role.

If writing is unavailable, keep a session-only mapping and say it was not saved. Do not provision external services or ask for API credentials as a setup fallback.

## 4. Report

State the effective mappings, what was changed, whether it is active or needs a new session, and any model-diversity limitation. Do not claim that persistence or a changed setting proves a worker has run successfully.
