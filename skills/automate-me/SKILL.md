---
name: automate-me
description: "Use for \"automate me\", \"create/update/refresh my -mode skill\", \"turn/capture my preferences or working style into a skill\", or wanting agents to follow how the user works. Drafts or revises a personal -mode skill with native skill files and unslop, optionally pulling fresh evidence from accessible recent transcripts."
disable-model-invocation: true
---

# Automate me

A guided flow for turning the user's working conventions into a skill agents will follow. The output is one `-mode` skill tailored to them (e.g. `jay-mode`, `priya-mode`).

This flow combines an inline history review (step 1), native skill authoring, and the **unslop** skill for prose. Use an installed authoring skill if available; otherwise create or edit the supported `SKILL.md` directly. It does not require another editor's built-in skill or a separate history service.

## Flow

### 0. Check for an existing skill

Look in the active project's `.agents/skills/` and established `.devin/skills/` for a mode skill matching the user's handle. Include a personal skill directory only when the active host exposes it and it is in scope. Do not scan unrelated projects or edit an installed plugin cache. If one exists, confirm intent through the available native question tool or a short chat question, unless they already said "update my skill" or similar:

- Update the existing skill (default for repeat runs)
- Start fresh (rare, ask why before doing it)

Update mode changes the rest of the flow:
- Step 1 mines only history since the skill was last edited when its revision time is known (`git log -1 --format=%cI <path>` for a tracked skill); otherwise use the stated history window and disclose the missing revision marker.
- Step 2 asks what's changed or missing, not what to capture from zero.
- Step 4 edits the existing file in place. Preserve sections the user hasn't contradicted. Revise ones with new evidence. Add new sections only for genuinely new rules.

### 1. Mine their history

Locate authorized history before fanning out: the native session view, the current or user-provided transcript, or supplied Devin CLI `--export` ATIF files. When those do not cover the period, open `sessions.db` in the CLI data directory read-only and read only sessions whose working directory is the active project. Its schema is internal and version-dependent, so report the history as unavailable if it cannot be read as expected. Agent Memory can supply leads and source links, but verify repeated preferences in the underlying records before treating them as evidence. Scope history to the active project and the user's requested period. Do not read another data directory, scan other projects, or create a history collector. If only this conversation is available, say so and use the user's explicit preferences without claiming a pattern across unseen sessions.

Survey recent agent conversations within that scope for recurring patterns. If enough records are available, split the identified history among native subagents using the available profiles in the Subagents section of **poteto-mode**. Otherwise read it directly. Each worker receives exact in-scope records and returns a short list of patterns with session or file/message references. A summary can suggest a preference but cannot prove which tools a child used; those claims require actual tool-call records. Default signals worth hunting:

- Response preferences (length, tone, format, "dumb it down" corrections)
- Delegation habits (subagents, models, specialized workflows, parallelism)
- Verification posture (what "done" means, unit tests vs live repro, reviewers)
- Code and prose discipline (style, principles cited, lint/format tools)
- Process conventions (worktrees, commits, PRs, review/merge tooling)
- Meta preferences (fixing skills mid-task, proposing new ones)

Cross-check across slices before elevating a signal. Patterns seen in 2+ slices are high-confidence. Lone signals are weak and usually get dropped.

### 2. Ask the user directly

History misses intent that hasn't come up yet. Ask only about material gaps not already settled by the user. Prefer an available native structured-question tool, using only its supported arguments and option limits; otherwise ask a short chat question.

Start with one or two concrete questions about the missing preferences, with a few choices when useful. Follow up only when the answer affects the skill. Do not require a specific question API or repeat preferences already supplied.

Don't dump 20 questions.

### 3. Cluster findings

Group the combined signals into sections. Common ones (use only what applies):

- **Response style**: length, tone, format.
- **Autonomy**: how much to do without asking, MCP tool use.
- **Understand first**: which skills to reach for when scoping or investigating a change.
- **Subagents**: default, parallelism, model-to-task, specialized workflows.
- **Prose / code discipline**: principles, lint tools, style guides.
- **Review and verify**: repro posture, verification skills, live-testing tools.
- **Process**: git worktrees, commits, PRs, review/merge tooling.
- **Skills**: skill-authoring habits, fix-the-skill-first, proposing new skills.

The **poteto-mode** skill shows the shape. Read it for granularity. Don't copy its content. The user's rules are not the same as poteto-mode's.

### 4. Draft the skill

Use an installed native authoring skill when available, or edit the skill file directly. Placement:

- Path: preserve an existing editable source skill's location. For a new project mode, use `.agents/skills/<handle>-mode/SKILL.md` or the project's established `.devin/skills/<handle>-mode/SKILL.md`. For personal scope, use a user-owned skill directory explicitly supported by the active host. Do not write an installed plugin cache or an unverified editor-specific path.
- Handle: the user's first name or chosen identifier.
- Frontmatter `description`: trigger on their name + `/<handle>-mode` + "work in their style", not on generic keywords like "write code" or "review PR".
- Frontmatter formatting: include `name` and `description`. Keep `description` as one YAML scalar. Quote it or use `description: >-` with indented continuation lines when punctuation or wrapping requires it.
- Frontmatter `disable-model-invocation: true` by default. Opt out only if the user explicitly wants their mode to apply on every turn.

### 5. Iterate on prose

Apply the **unslop** skill and the available authoring guidance to every line. Validate frontmatter and referenced files.

Show the draft to the user and take feedback. Expect multiple iterations. Cut ruthlessly. A mode skill is not a manual.

### 6. Land it

For an authorized repository change, work in a worktree from its default branch, commit the scoped changes, and open a PR. Don't push to the default branch directly. A personal skill outside a repository is saved to its supported user-owned location without creating a repository or PR. Confirm the saved path and report what was checked; do not claim the host loaded it unless that was observed.

## Guardrails

- **Don't overfit to one conversation.** Inferred habits need repeated evidence, and conflicting signals need clarification. A preference the user explicitly asks to preserve is sufficient without mining more history.
- **Don't be clever.** Restating other skills' contents, inventing metaphors, or writing "poetic" prose for an agent reader is cost without benefit. Keep it operational.
- **Reference, don't inline.** Other skills the user relies on should appear as path references, not pasted excerpts. Same for any principle docs they maintain elsewhere.
- **Keep sections minimal.** Only add a section if the user has a specific, non-default rule there. "Communicate clearly" is not a section. "Short paragraphs. Tables when comparing options. Bullets only when items are genuinely parallel." is.
- **Name conventions generic.** Use "the user" or "the human" in imperatives, not the author's first name.
- **Don't force symmetry.** If a user has no process rules worth writing down, skip the Process section entirely.

## Evaluation

A `-mode` skill is subjective output. An automated benchmark loop isn't useful here. Review it with the user: does it read like them? Did it miss anything? Then save the agreed version.

Run a description-optimization loop only if the skill's trigger accuracy turns out to be a problem in practice.

## When not to use

- User wants a task-specific skill (not working conventions): use the native authoring workflow alone, with no history mining.
- User wants to capture one narrow workflow (e.g. "how I write commit messages"). That's a regular skill, not a mode skill.

