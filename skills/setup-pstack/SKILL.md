---
name: setup-pstack
description: Configure pstack's models per role using Devin's native worker profiles, including model discovery and creating a profile for a selected model. Use for /setup-pstack, "configure pstack models", "match Cursor's models", "pstack budget", or changing pstack's worker choices. Basic use needs no setup.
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

The bundled Opus, Codex, and Gemini profiles can serve any role, not only panels. If the user asks to follow Cursor's model choices, prefer detected Opus models for implementation, judgment/prose, and `swarm workers`; prefer detected Fable/Opus/Gemini models for the three panel seats. Fable and Opus share Anthropic as their vendor. If a requested family is unavailable, show the gap and a suitable available alternative, such as the bundled Codex profile, without calling it the same model mix. Preserve existing user choices outside the requested changes.

A budget request is not permission to invent reasoning controls. Use only model variants or controls confirmed by the installed host. The documented custom-profile format has no reasoning-effort field, so Cursor's automatic budget ladder and `xhigh`/`fast` suffixes are not reproduced by default. State that limit, and use the user's model preferences to choose among available models. Do not claim a cheaper model or a particular price without current evidence.

## 3. Apply only requested preferences

If the user only asked to inspect setup, report the mapping and stop. If they requested a change, use their specified choices and ask only for missing choices that affect the result. Honor the host's settings and permissions.

Reuse a suitable bundled or existing profile when it has the selected model. A request to configure role models, including matching Cursor's mix, also covers creating the missing native Local profiles needed for those choices. Write a Markdown profile under `.devin/agents/` for a requested project scope or `~/.config/devin/agents/` for user scope, with a unique `name:`, a task-specific `description:`, and `model:` set to the verified identifier. Default persistent pstack preferences and their profiles to user scope. Put the same worker-brief requirements as the bundled model profiles in its body. Use exact identifiers when the user needs reproducible versions; the bundled aliases follow the latest family versions. Do not grant extra permissions, enable nesting, edit the installed plugin cache, or replace an unrelated profile. Report the selected scope and definitions.

After creating or changing a profile, verify that Devin exposes it before selecting it. If a new session is needed, report the configuration as saved but not active. Report configuration-only checks separately from any live worker run.

When persistence is requested and the host does not own these settings, update only the selected `role: profile-or-mode` lines in `~/.config/devin/pstack-models.md`, preserving unrelated entries. This is a preferences file read by pstack skills, not a native Devin config or a model router. Panel values are comma-separated profile or mode names. Save profile identifiers, not raw model identifiers, in Local role lines. Keep project-only profiles in a host-managed project mapping or a session-only mapping, not in this global file. Do not store credentials or unsupported model IDs, and do not change global model settings merely to route one role.

If writing is unavailable, keep a session-only mapping and say it was not saved. Do not provision external services or ask for API credentials as a setup fallback.

## 4. Report

State the effective mappings, what was changed, whether it is active or needs a new session, and any model-diversity limitation. Do not claim that persistence or a changed setting proves a worker has run successfully.
