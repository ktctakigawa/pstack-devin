---
name: recall
description: "Reconstruct your recent working context from your own chat history, live state, and the shared record (user reports, prior fixes, incidents), then hand back a tight current-state brief. Use for 'recall my work on X', 'catch me up', 'what have I been working on', 'where did I leave off', before starting or resuming work."
disable-model-invocation: true
---

# Recall

**Before you start or resume work, you rebuild the user's recent working context and hand back a tight capsule of where things stand now and what to do next.**

Keep it tight and on-topic. Read only what the in-scope threads need, then stop.

Your context lives in two records. Your own chat history holds what you did and decided. The shared record holds everything that happened around the same code under other names: the symptoms users keep reporting, the fixes that shipped and got reverted, the errors still firing in prod. That second record lives in source control, the issue tracker, chat and issue channels, long-form docs, and error tracking. A feature with a long bug tail keeps most of its story there, so don't reconstruct it from your transcripts alone.

Use only history the active Devin host exposes through its native session view, the current or user-provided transcript, or authorized export files. When those do not cover the window, open `sessions.db` in the CLI data directory read-only and read only sessions whose working directory is the active workspace. Its schema is internal and version-dependent, so report the history as unavailable if it cannot be read as expected. Devin CLI's `--export` writes ATIF; inspect the supplied format instead of assuming a JSONL layout. Agent Memory can provide durable leads and links to source sessions, but every claim it suggests must be checked against the underlying session, export, database record, or artifact before use. Do not read another data directory, scrape private stores, or scan unrelated projects. If recent history is not accessible, say which records are available and reconstruct only that scope. No separate history service is required.

1. Classify, then route. One specific prior chat to resume is the `session-pickup` playbook, not this. Turning habits into a durable skill is `automate-me`. A human-readable summary of your work is a different task. Recall loads working context across recent chats before you act. If the user already gave you a full state capsule (paths, branch, the change), use it and skip the mining.
2. Lock the scope before searching. Pin the window ("recent" is a real range, default the last 7 days), the topic if named, and the workspace (default the active one. Never read another project's transcripts without being asked). State the scope back. Never quietly turn "all" into "recent N".
3. Search the accessible history. For a large corpus, split only the identified records among available native subagents, resolving profiles through the Subagents section of **poteto-mode**. For one or two chats, search directly. Order by session or message timestamps where present, not identifier names; an export file's modification time alone does not establish when the conversation happened. Search the topic before reading relevant regions and skip duplicate, unrelated, eval, and test material. Each result uses the same schema: topic, the user's goal, decisions, open threads, struggles and corrections, and artifacts (PRs, tickets, branches), citing the session identifier or supplied file and message location. Keep bulk transcripts out of the main thread. A partial corpus must be labeled partial, not summarized as all recent work.
4. Sweep the shared record whenever the topic names a feature, file, subsystem, area, or bug. This is the default, and "my work on X" does not exempt it. Use only sources already available through authenticated tools. An investigator for each source can run in parallel with history mining when an available native profile has the needed read access. Ask each "what's the current state, what's been tried and didn't hold, and what are users still reporting". Do not assume another editor's agent modes or broaden permissions to obtain missing access. Null results are findings; an unavailable source is a coverage gap, not a null result. Fold the findings and gaps into the brief. Skip this step only for pure activity recall with no named target ("what did I do this week"), where your own history and live state are the entire answer.
5. Verify against live state. Take the PRs, branches, and tickets that the search surfaced and check them with available `git`, authenticated forge tools, or the connected source. When the answer hinges on tools an agent ran, files it read, or errors it hit, inspect the actual tool-call records. A summary, final answer, or ATIF export that omits child tool calls cannot establish those actions. Mark missing execution evidence as unverified rather than inferring it from a successful result.
6. Write the brief to the contract below. Group by thread. Stay on the named topic.

## Output contract

Lead with the capsule, then the thread status, then the problems, then the next move. Deeper detail goes below or gets cut.

- **Capsule.** At most 5 bullets. What this work is and where it stands overall.
- **Threads.** One line each, prefixed with exactly one status tag: `[merged #N]`, `[open PR #N]`, `[in flight <branch>]`, `[verified, uncommitted]`, `[reverted #N]`, or `[planned, not started]`. A thread with no tag is not done yet, so tag it.
- **Problems.** At most 5, the recurring ones. Include the symptoms users keep reporting and any fix that shipped and was reverted, so the next attempt starts where the last one failed.
- **Next move.** The single most useful next action, concrete.

An adjacent feature or ticket stays out unless it blocks this one. When the capsule and thread lines outgrow a screen, cut detail before you cut threads. Write the brief through the **unslop** skill, cite chat findings by the actual session identifier or supplied transcript/export location and shared-record findings by their source (PR #, ticket ID, chat permalink, error-tracker issue), and sanitize private context before any public output. State the searched scope and any history or source gaps.

**Reply:** the brief, to the contract above.
