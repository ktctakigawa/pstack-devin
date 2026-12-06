# pstack in Devin

pstack skills use Cursor names. In Devin, read this file once per session, then map each Cursor name in a skill with the tables below. `<pstack>` means the folder that holds `skills/` and `docs/`. If a Cursor field has no row, drop it and say so. Never pass a field or value the tool schema rejects. The user's instructions and the session's permissions, model policy and approval gates come before any step in a skill.

This port covers Devin Local, which is the CLI and Devin Desktop. Devin Cloud sessions are untested, so the plugin manifest loads in Local only.

## Tools

| Cursor | Devin |
| --- | --- |
| `Task` | `run_subagent`. It takes a profile, never a model name. Read the result with `read_subagent`. |
| `AskQuestion` | `ask_user_question`. A subagent does not have it, so a subagent reports the question to its parent. A `-p` run has the tool, but a call returns `Tool execution was rejected: User canceled the question` without asking anyone, so a `-p` run asks in plain text. |
| Open a todolist, or copy steps into the todolist tool | `todo_write`. |
| Run another pstack skill (`/name` or "the **name** skill") | Read `<pstack>/skills/<name>/SKILL.md` and follow it. When you tell the user to type it, write `/pstack:<name>`. |
| `Grep`, `Glob` | The session's search tools, or `rg` in the shell when the session has none. |

## Subagent fields

| Cursor | Devin |
| --- | --- |
| `subagent_type: generalPurpose` | Profile `subagent_general`. It runs on the parent's model. |
| `poteto-agent`, `comment-sicko` | Profile `subagent_general`, unless the role has a line in the model file. See Models. Open the brief with `Read <pstack>/agents/<name>.md and follow it as your operating instructions.` and give the absolute path. |
| The `model:` line in `poteto-agent`'s file | This tree removes it. Nothing in the plugin pins a model. |
| `readonly: true` | Profile `subagent_explore`. It runs on Devin's default subagent model, not the parent's. Devin documents its tools as read-only codebase tools plus web search, with no file edits and no URL fetch. When the work needs a tool `subagent_explore` lacks, or the role must run on the parent's model, use `subagent_general`, say "do not edit files" in the brief, and check `git status` afterward. When the role must run on a pinned model, use that profile, say "do not edit files" in the brief, and check `git status` afterward. |
| `readonly: false` | Profile `subagent_general`. |
| `environment: "cloud"` | A Local background subagent in its own Git worktree. Devin does not isolate a subagent's checkout, so create the worktree first and name its path and base commit in the brief. When you cannot create one, run the writers one after another and say so. |
| `environment: "local"` | Omit. |
| `cloud_base_branch: <b>` | Create the worktree from `<b>`. |
| `run_in_background: true` | `is_background: true`. A background subagent uses only the tools already approved in this session. Any other tool is denied without a prompt. |
| `resume` | `resume` with the agent id. A resumed subagent runs in the foreground. |
| `file_attachments` | List the paths in the brief. |
| Stopping a subagent | No tool stops a running subagent. The user cancels it in the subagent panel. Interrupting the parent parks its subagents and does not end them. Report each subagent whose stop you could not confirm. |
| A subagent that spawns subagents | A subagent has no `run_subagent`. The parent dispatches the nested work. |

## Models

`subagent_general` runs on the parent's model. `subagent_explore` and a profile without `model:` run on Devin's default subagent model. That model is the server router, or `agent.subagent_model` in `~/.config/devin/config.json` when set. A skill's model slug is a Cursor default, so it never selects a model here.

| Cursor | Devin |
| --- | --- |
| A model slug, such as `claude-opus-5-5-xhigh-fast`, or any `claude-`, `gpt-`, `grok-`, or `gemini-` slug | Ignore the slug. Use the role's line in the model file, and `subagent_general` when it has none. |
| `auto` or `inherit-parent` | `subagent_general`. |
| The `pstack-models.mdc` rule, `~/.cursor/rules/pstack-models.mdc` | `~/.config/devin/pstack-models.md`. Devin does not load it, so read it when a skill resolves a role. Each value is a Devin profile name, `inherit-parent`, or `auto`. If the file or the role's line is missing, use `subagent_general`. |
| Raising or lowering a role's reasoning level for the job | Drop it. A profile fixes its model. |
| "If the Task tool rejects a slug" | Devin does not reject a model it does not know. The subagent runs on another model and reports nothing. So `/pstack:setup-pstack` checks each model against the catalog before it writes a profile. Name a subagent's model in a report only when its profile pins a model that the catalog lists. |
| A `readonly: true` spawn whose role resolves to a model through a model-file line or the cross-vendor judge | The model mapping wins. Use that profile, or `subagent_general` for the parent's model. Say "do not edit files" in the brief. Never use `subagent_explore`. |
| A panel, such as `arena runners` or `interrogate reviewers` | One subagent per list entry. With no model file, every seat uses `subagent_general` and runs on the parent's model. Say in the report that the panel had no model diversity. |
| A judge or second opinion on another vendor's model | Use a profile from the model file whose pinned model comes from another vendor than the parent's. With none, write `Skipped in Devin: cross-vendor judge. No profile pins another vendor's model.` and do not count the judgment as done. |

## setup-pstack

`/pstack:setup-pstack` is optional. Follow its steps with these changes:

- Detect. Run `devin models list --format json`. The valid models are its `model_uid` values.
- Defaults. Every role defaults to `inherit-parent`. A Cursor default slug is a choice only when the catalog lists the same `model_uid`.
- Budget. The budget step applies only to a role with a pinned model. Pick the `model_uid` of the same family at the target effort from the catalog. Never build an identifier by hand.
- Validate. The catalog is the only check, because Devin runs an unknown model identifier on another model without an error.
- Write. For each pinned model, write `~/.config/devin/agents/pstack-<model_uid>.md` with `name: pstack-<model_uid>`, `model: <model_uid>`, a one-line `description`, and the body `Read the files your brief names, then do the task.` Then write `~/.config/devin/pstack-models.md` with no frontmatter, the comment lines, the `# defaults: 3` line, the `# budget` line, and one line per role. A role's value is a profile name, `inherit-parent`, or `auto`. Overwrite the whole file. Never write inside `<pstack>`.
- Confirm. A new profile is available in the next session.

## Paths

| Cursor | Devin |
| --- | --- |
| `.cursor/skills/`, `~/.cursor/skills/` | `.devin/skills/`, `~/.config/devin/skills/` |
| `~/.cursor/plugins/`, `.cursor-plugin/plugin.json` | `<pstack>`, `.devin-plugin/plugin.json`. Devin manages the installed copy, so never write in it. |
| `.cursor/rules/*.mdc`, always-applied rules | `AGENTS.md` at the project root, or `.devin/rules/*.md`. The model file is the exception. See Models. |
| `https://github.com/cursor/plugins/blob/main/pstack/<path>` | `<pstack>/<path>` when that file exists. Read the local copy and never fetch it. Give the user the URL when they need a link. |
| Transcripts in `~/.cursor/projects/<slug>/agent-transcripts/` | Devin has no transcript folder. See History. |

## History

Pick the source by what the skill needs. Read only this workspace's sessions.

| Need | Source |
| --- | --- |
| The current run, for an audit or an evaluation | The session started with `devin --export <path>`. The CLI writes the conversation to that path in ATIF after each turn. A session started without the flag has no export. Always pass a path. |
| One earlier session | Use the native session view or a user-supplied export first. When the original working directory is known, run `devin list --format json` there to find the session id. Otherwise use the interactive `devin --resume` picker, which lists all sessions. An export is written only after a turn completes; resuming alone does not create one. Do not add a turn only to create an export unless the user authorizes that write. If no usable history or export exists, report the trail as unavailable. |
| Many earlier sessions, in `recall` and `automate-me` only | Devin has no bulk export. Open `sessions.db` in the CLI data directory read-only. The directory is `$XDG_DATA_HOME/devin/cli/` when `XDG_DATA_HOME` is set and `~/.local/share/devin/cli/` otherwise. Read only sessions whose working directory is this workspace. Its schema is internal and changes between versions. If you cannot read it, report that the history is unavailable. |

An export of the parent does not hold a subagent's tool calls. When a subagent's record is missing, mark its operations `UNVERIFIED`. A summary or a memory note never proves that a tool ran. pstack does not create, store, or sync memory.

## Cursor-only features

When a step needs one of these, put one line in your reply, `Skipped in Devin: <step>. <reason>.`, then go on to the next step. Do not stop, ask, or retry. When a later step needs what the skipped step made, such as a URL or a key, leave a placeholder and name it in the line. Never build a service, a scheduler, or an API integration to replace a skipped feature.

| Cursor | Devin |
| --- | --- |
| Cursor Automations: routines, `update_state` routine calls, `api2.cursor.sh/automations` webhooks, routine wakes, and `SendToUser` secret requests | Skip with the line. |
| The Benny automation pack in `automations/benny/` | Not skipped. `/pstack:benny` runs it once in this session. Read [Benny in Devin](devin-benny.md) for its mappings. |
| Bugbot | Bugbot and Devin Review comments on a GitHub PR are ordinary review threads, so triage them with the forge command that the step gives. Skip a step that starts, waits for, or configures a review bot when the PR has no check or comment from it. |
| Cursor cloud agents | `environment: "cloud"` maps to a worktree, as in Subagent fields. Skip a step that needs the cloud agent itself, such as its dashboard status or its own machine. |
| A built-in PR tool | Use the forge command that the step gives, such as `gh pr create`. That is not a skip, so write no line. |
| `/loop` until a check passes | Keep iterating in this session. `/goal <objective>` continues a run across turns, but only the user can type it. It pauses after 50 turns and some plans do not have it. When the run must outlast this turn, tell the user to start it with `/goal`. |
| `/loop` on an interval, such as `/loop 1h` | Skip with the line. Devin has no timer. Do not use cron, launchd, or a sleep loop instead. |
| Custom Mode | A skill stays in context for the rest of the session. Start a new session to work without it. |
| `cursor-team-kit`: `deslop`, `control-ui`, `control-cli` | The plugin is not installed. For `deslop`, do the cleanup pass yourself. For a control skill, drive the real interface with the session's tools: the shell for a CLI, a browser tool when the session has one, or the project's own driver. When no tool reaches the surface, the verification stays incomplete, and you say so. |
| `/create-skill` | Write `.devin/skills/<name>/SKILL.md` by hand. |
