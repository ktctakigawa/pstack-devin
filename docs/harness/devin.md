# pstack in Devin

pstack skills use Cursor names. Read this file before following a pstack workflow in each session or subagent conversation. Apply these mappings to the skill, its playbooks and its agent briefs when their instructions differ. `<pstack>` means the folder that holds `skills/` and `docs/`. If a Cursor field has no row, drop it and say so. Never pass a field or value the tool schema rejects. The user's instructions and the session's permissions, model policy and approval gates come before any step in a skill.

This port covers Devin Local, which is the CLI and Devin Desktop. Devin Cloud sessions are untested, so the plugin manifest loads in Local only.

## Tools

| Cursor | Devin |
| --- | --- |
| `Task` | `run_subagent`. It takes a profile, never a model name. Read the result with `read_subagent`. |
| `AskQuestion` | `ask_user_question`. A subagent does not have it, so a subagent reports the question to its parent. A `-p` run has the tool, but a call returns `Tool execution was rejected: User canceled the question` without asking anyone, so a `-p` run asks in plain text. |
| Open a todolist, or copy steps into the todolist tool | `todo_write`. |
| Run another pstack skill (`/name`, bare `name`, or "the **name** skill") | Read `<pstack>/skills/<name>/SKILL.md` directly and follow it. For "the **name** principle skill" or a short principle name, use `<pstack>/skills/principle-<name>/SKILL.md`. Check that the file exists. When you tell the user to type a command, use the full folder name in `/pstack:<name>`. Pass this mapping and absolute file paths to a subagent that needs them. |
| `Grep`, `Glob` | The session's search tools, or `rg` in the shell when the session has none. |

## Subagent fields

| Cursor | Devin |
| --- | --- |
| `subagent_type: generalPurpose` | Profile `subagent_general`. It runs on the parent's model. |
| `poteto-agent`, `comment-sicko` | Resolve the role through Models and pass the absolute paths to this adapter and `<pstack>/agents/<name>.md`. Tell the subagent to read the adapter first, then follow the agent file. A direct choice of `pstack:poteto-agent` or `pstack:comment-sicko` uses that custom profile's default model and tools. These profiles also carry their own adapter lookup instructions. |
| Cursor agent frontmatter `model`, `is_background`, `readonly` | The generator strips these fields from the bundled briefs. Select the role's model via its Devin profile, pass background execution in the spawn call, and use the read-only selection below. A user-created Devin profile may use the supported `model:` and `allowed-tools:` fields. |
| `readonly: true` | Use the read-only selection below. |
| `readonly: false` | Resolve the role in Models, falling back to `subagent_general` when no model is configured. |
| `environment: "cloud"` | A Local background subagent in its own Git worktree. Devin does not isolate a subagent's checkout, so create the worktree first and name its path and base commit in the brief. When you cannot create one, run the writers one after another and say so. |
| `environment: "local"` | Omit. |
| `cloud_base_branch: <b>` | Create the worktree from `<b>`. |
| `run_in_background: true` | `is_background: true`. A background subagent uses only the tools already approved in this session. Any other tool is denied without a prompt. |
| `resume` | `resume` with the agent id. A resumed subagent runs in the foreground. |
| `file_attachments` | List the paths in the brief. |
| Stopping a subagent | In the CLI, press `x` on the running subagent in the panel. For a foreground subagent, press `Esc` twice or `Ctrl+C` with an empty input. With a draft, `Ctrl+C` clears the draft first. Interrupting the parent parks subagents and they can resume on the next message. Confirm each stop separately. |
| A subagent that spawns subagents | The parent dispatches nested work by default. Custom profiles can explicitly opt into nested spawning via `max-nesting`. |

### Read-only selection

- When the task only needs read-only codebase tools or web search and has no required role model, use `subagent_explore`. Its tool access excludes file edits, shell commands, arbitrary URL fetches and integrations such as Slack.
- When a role resolves a model or the task needs ordinary tools like shell access, use the resolved profile or `subagent_general` for the parent model. Tell it to make no edits and check `git status --short` before and afterward. This is an instruction to the worker. If the task requires enforced read-only access, use a profile whose actual tool permissions provide it or report the limitation.

## Models

| Devin profile | Model | Tools |
| --- | --- | --- |
| `subagent_general` | Parent session model | Ordinary tools in the foreground, subject to approvals. Only pre-approved tools in the background. |
| `subagent_explore` | Default subagent model | Read-only codebase tools and web search. |
| Custom profile without `model:` | Default subagent model | Tools permitted by the profile and session. |

In [Devin's default subagent model settings](https://docs.devin.ai/cli/subagents#enterprise-controls), the server router ordinarily chooses at spawn time based on plan, availability and allowed models. An org or Enterprise admin can pin the team default. A permitted `agent.subagent_model` in the user `config.json` takes precedence over both for new sessions. If the selected model is disallowed, Devin uses the team default. Admin **None** disables subagents entirely, including `subagent_general`. The user's settings cannot re-enable them.

| Cursor | Devin |
| --- | --- |
| A model slug, such as `claude-opus-5-5-xhigh-fast`, or any `claude-`, `gpt-`, `grok-`, or `gemini-` slug | Ignore the slug. Use the role's line in the model file, and `subagent_general` when it has none. |
| `auto` or `inherit-parent` | `subagent_general`. |
| The `pstack-models.mdc` rule, `~/.cursor/rules/pstack-models.mdc` | `pstack-models.md` under the Devin user config directory in Paths. Read it explicitly whenever a skill resolves a model role. Values are Devin profile names, `inherit-parent`, or `auto`. If the file or the role's line is missing, use `subagent_general` for that role. |
| Raising or lowering a role's reasoning level for the job | Drop it. A profile fixes its model. |
| "If the Task tool rejects a slug" | A successful spawn can fall back from an unknown model. Check the profile's `model:` against the current catalog. Report the configured model separately from the runtime model, and verify the latter from available execution metadata. |
| A panel, such as `arena runners` or `interrogate reviewers` | One subagent per list entry. Without role settings, all seats inherit the parent model through `subagent_general`. Say that the panel had no model diversity. |
| A judge or second opinion on another vendor's model | In pool order, open each named profile and verify its `model:` and provider from the catalog or official model information. Compare with the confirmed parent model and provider. Skip aliases and unconfirmed candidates. If the parent or a different provider cannot be confirmed, skip the cross-vendor step and say why. If a judge ran but its runtime provider is unavailable, report the configured provider and leave the cross-vendor execution unverified. |

## setup-pstack

`/pstack:setup-pstack` is optional. Follow its steps with these changes:

- Detect. Run `devin models list --format json`. The valid models are its `model_uid` values.
- Defaults. Every role defaults to `inherit-parent`. A Cursor default slug is a choice only when the catalog lists the same `model_uid`.
- Reload. Read the saved budget and role values from `pstack-models.md`. For each saved profile name, including every panel seat, open its definition under the Devin user config directory's `agents/` and read `model:` before checking the catalog or adjusting effort. Prefer the matching active profile when the CLI lists its source path. Treat `inherit-parent` and `auto` as aliases. If a definition or its `model:` is missing, or the model is unavailable, ask for a replacement before writing changes. The profile name is an identifier and may have any suffix.
- Budget. The budget step applies only to a role with a pinned model. Pick the `model_uid` of the same family at the target effort from the catalog. Never build an identifier by hand.
- Validate. Show the profile names and their resolved `model_uid` values before saving. Skip Cursor's legacy slug migration for Devin role files.
- Write. Keep the saved profile name and file for every role or panel seat whose resolved model is unchanged. For a new or changed pin, use the selected profile or create a definition under the Devin user config directory's `agents/`. Use `pstack-<model_uid>` for the new file stem and `name:` when free, or add a suffix when occupied. Set `model: <model_uid>`, a one-line `description`, and a body that tells the worker to read the adapter and other files named in its brief first. Leave existing definitions intact. Save `pstack-models.md` without frontmatter, with the comment lines, `# defaults: 3`, `# budget`, and one line per role. Store the profile name, `inherit-parent`, or `auto` in each role entry. Never write inside `<pstack>`.
- Confirm. A new profile is available in the next session.

## Paths

Use `~/.config/devin/` as the Devin user config directory on macOS and Linux, and `%APPDATA%\devin\` on Windows. It holds `config.json`, user `agents/` and `skills/`, and the pstack role file if you set one up.

| Cursor | Devin |
| --- | --- |
| `.cursor/skills/`, `~/.cursor/skills/` | `.devin/skills/` in the project or `skills/` in the Devin user config directory. |
| `~/.cursor/plugins/`, `.cursor-plugin/plugin.json` | `<pstack>`, `.devin-plugin/plugin.json`. Devin manages the installed copy, so never write in it. |
| `.cursor/rules/*.mdc`, always-applied rules | Devin can read Cursor rules in place when Cursor config reading is enabled. When moving an always-applied rule into Devin's format, put plain Markdown in the project root's `AGENTS.md`, or add YAML frontmatter with `trigger: always_on` to a file in `.devin/rules/`. See the [rules reference](https://docs.devin.ai/cli/extensibility/rules) for other trigger types. The pstack model file is read explicitly as described in Models. |
| `https://github.com/cursor/plugins/blob/main/pstack/<path>` | `<pstack>/<path>` when that file exists. Read the local copy and never fetch it. Give the user the URL when they need a link. |
| Transcripts in `~/.cursor/projects/<slug>/agent-transcripts/` | Use the workspace-scoped sources in History. |

## Skill activation

Devin honors upstream `disable-model-invocation: true`. It disables model activation while keeping the slash command available. The [CLI skill docs](https://docs.devin.ai/cli/extensibility/skills#skill-triggers) specify `triggers: [user]` for the same activation policy, and the [product skill docs](https://docs.devin.ai/product-guides/skills) document both forms. Cursor's `paths:` field has no documented Devin skill equivalent. Follow the skill's Devin trigger configuration or open its file directly when a workflow requires it. Use `devin skills list --trigger user` and `--trigger model` to check your build's catalog. Use `devin skills list --help` for available output options.

## History

Pick the source by what the skill needs. Read only this workspace's sessions.

| Need | Source |
| --- | --- |
| The current run, for an audit or an evaluation | Start with `devin --export <path>`, using an explicit writable path to make the ATIF export easy to locate. The CLI writes after each completed turn. [The flag accepts an omitted path](https://docs.devin.ai/cli/reference/commands) and then uses a default. In-session `/export` shows export information. |
| One earlier session | Use the native session view or a user-supplied export first. When the original working directory is known, run `devin list --format json` there to find the session id. Otherwise use the interactive `devin --resume` picker, which lists all sessions. An export is written only after a turn completes; resuming alone does not create one. Do not add a turn only to create an export unless the user authorizes that write. If no usable history or export exists, report the trail as unavailable. |
| Many earlier sessions, for example in `recall` or `automate-me` | Start with the native history view or supplied exports. If necessary and authorized, use the existing local store read-only and filter records by the target workspace before reading conversation content. If the format, schema or workspace association cannot be verified, report the history as unavailable. |

For SQLite on macOS and Linux, look for `sessions.db` in `$XDG_DATA_HOME/devin/cli/`, or `~/.local/share/devin/cli/` when unset. `DEVIN_SESSIONS_DIR` can move the database (documented since CLI v3000.11.92). `DEVIN_SESSION_STORE=files` selects an experimental file-backed store (v3000.11.205), so a SQLite database may be absent. On Windows, start with native history or exports and check the installed build's settings before assuming a store path. See the [CLI release notes](https://docs.devin.ai/cli/changelog/stable). When storage inspection needs shell or SQLite, use the parent or a shell-capable profile with a read-only brief and a read-only database connection. `subagent_explore` lacks those tools.

When a parent export lacks a subagent's tool calls, mark its operations `UNVERIFIED`. Use the actual execution record to confirm that a tool ran. pstack does not create, store, or sync memory.

## PR status and monitoring

Use `gh pr view` and `gh pr checks`, or equivalent commands from the connected forge, for status snapshots. Use a supported continuous or blocking status check when the workflow calls for monitoring. For example, `gh pr checks --watch` observes checks through completion. Check the PR state separately to confirm a merge. Report when only a single status check was possible.

The bundled `watch-pr` can install dependencies and write an install key under its own `node_modules/`. For Devin runs, leave the installed plugin untouched. If the bundled watcher is needed, copy the whole `skills/poteto-mode/scripts/` directory (including `watch-pr/`, `bootstrap.ts`, `package.json` and `bun.lock`) to an approved writable location. Check that Bun is available and that dependencies can be installed there if needed. With `--sandbox`, confirm the destination is the workspace or has a granted `Write(...)` scope. If the watcher needs to install or record data where writes are blocked, use the forge commands instead.

## Worktree cleanup

Use `worktree-audit.sh` for a read-only Git inventory. Its Cursor transcript data cannot establish Devin usage. Treat every bucket, including `safe`, as a suggestion. Check every candidate against the user's active or pinned work, available local session and subagent details, and worktree paths in worker briefs or records. A path absent from the session list can still be in use by a subagent. Keep worktrees that are in use or whose usage is unknown, and keep the playbook's gates for uncommitted work.

## Visuals and media

For `/visualize`, image generation in `teach`, and images or video in `ketchup` and `ketchup-video`, inspect this session's tools for the required generation or capture function and verify how this reply can show the result (inline, as an attachment, or by link). Use the available function only when it can produce a real artifact from the evidence. If inline display is unavailable, attach or link the existing artifact. If generation or capture is unavailable, give a concise written explanation or skip that step and report what was unavailable.

## Cursor-only features

When a step needs one of these, put one line in your reply, `Skipped in Devin: <step>. <reason>.`, then go on to the next step. Do not stop, ask, or retry. When a later step needs what the skipped step made, such as a URL or a key, leave a placeholder and name it in the line. Never build a service, a scheduler, or an API integration to replace a skipped feature.

| Cursor | Devin |
| --- | --- |
| Cursor Automations: routines, `update_state` routine calls, `api2.cursor.sh/automations` webhooks, routine wakes, and `SendToUser` secret requests | Skip with the line. |
| The Benny automation pack in `automations/benny/` | Run the [Benny entry skill](../../skills/benny/SKILL.md) once when the user invokes `/pstack:benny` or explicitly asks to run Benny. See [Benny in Devin](devin-benny.md). |
| Bugbot | Bugbot and Devin Review comments on a GitHub PR are ordinary review threads, so triage them with the forge command that the step gives. Skip a step that starts, waits for, or configures a review bot when the PR has no check or comment from it. |
| Cursor cloud agents | `environment: "cloud"` maps to a worktree, as in Subagent fields. Skip a step that needs the cloud agent itself, such as its dashboard status or its own machine. |
| A built-in PR tool | Use the forge command that the step gives, such as `gh pr create`. That is not a skip, so write no line. |
| `/loop` until a check passes | Keep iterating in this session. `/goal <objective>` continues a run across turns, but only the user can type it. It pauses after 50 turns and some plans do not have it. When the run must outlast this turn, tell the user to start it with `/goal`. |
| `/loop` on an interval, such as `/loop 1h` | Skip with the line. Devin has no timer. Do not use cron, launchd, or a sleep loop instead. |
| Custom Mode | A skill stays in context for the rest of the session. Start a new session to work without it. |
| `cursor-team-kit`: `deslop`, `control-ui`, `control-cli` | The plugin is not installed. For `deslop`, do the cleanup pass yourself. For a control skill, drive the real interface with the session's tools: the shell for a CLI, a browser tool when the session has one, or the project's own driver. When no tool reaches the surface, the verification stays incomplete, and you say so. |
| `/create-skill` | Write `.devin/skills/<name>/SKILL.md` by hand. |
