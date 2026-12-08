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
| `subagent_type: generalPurpose` | Profile `subagent_general`. See Models for profile behavior. |
| `poteto-agent`, `comment-sicko` | Resolve the role through Models and pass the absolute paths to this adapter and `<pstack>/agents/<name>.md`. Tell the subagent to read the adapter, then follow the agent file. A direct choice of `pstack:poteto-agent` or `pstack:comment-sicko` uses that custom profile. |
| Cursor agent frontmatter `model`, `is_background` | The generator strips these fields from the bundled briefs. Select the role's model via its Devin profile and pass background execution in the spawn call. A user-created Devin profile may use the supported `model:` and `allowed-tools:` fields. |
| `readonly: true` | Use the read-only selection below. |
| `readonly: false` | Default profile `subagent_general`. |
| `environment: "cloud"` | A Local background subagent in its own Git worktree. Devin does not isolate a subagent's checkout, so create the worktree first and name its path and base commit in the brief. When you cannot create one, run the writers one after another and say so. |
| `environment: "local"` | Omit. |
| `cloud_base_branch: <b>` | Create the worktree from `<b>`. |
| `run_in_background: true` | `is_background: true`. See Models for tool access. |
| `resume` | `resume` with the agent id. A resumed subagent runs in the foreground. |
| `file_attachments` | List the paths in the brief. |
| Stopping a subagent | Confirm each stop separately. Interrupting the parent parks running subagents and they can resume. See [Devin subagent controls](https://docs.devin.ai/cli/subagents#cancelling-subagents). |
| A subagent that spawns subagents | The parent dispatches the nested work. |

### Read-only selection

- For a task covered by the read-only tools in Models with no required role model, use `subagent_explore`.
- For a task that needs a role model or tools outside that set, use the resolved profile or `subagent_general`. Give it a read-only brief and check `git status` afterward. If enforced read-only access is required, use a profile with those permissions or report the limitation.

## Models

| Devin profile | Model | Tools |
| --- | --- | --- |
| `subagent_general` | Parent session model | Ordinary session tools, subject to approvals. |
| `subagent_explore` | Default subagent model | Read-only codebase tools and web search. Excludes file edits, shell, arbitrary URL fetches and integrations such as Slack. |
| Custom profile without `model:` | Default subagent model | Tools permitted by the profile and session. |

Custom profiles with `model:` request that model. Background subagents use only tools already approved for the session. Devin settings control the default subagent model and may disable subagents altogether. [Devin enterprise controls](https://docs.devin.ai/cli/subagents#enterprise-controls).

| Cursor | Devin |
| --- | --- |
| A model slug, such as `claude-opus-5-5-xhigh-fast`, or any `claude-`, `gpt-`, `grok-`, or `gemini-` slug | Ignore the slug. Use the role's line in the model file, and `subagent_general` when it has none. |
| `auto` or `inherit-parent` | `subagent_general`. |
| The `pstack-models.mdc` rule, `~/.cursor/rules/pstack-models.mdc` | `pstack-models.md` under the Devin user config directory in Paths. Read it explicitly whenever a skill resolves a model role. Values are Devin profile names, `inherit-parent`, or `auto`. If the file or the role's line is missing, use `subagent_general` for that role. |
| Raising or lowering a role's reasoning level for the job | Drop it. A profile fixes its model. |
| "If the Task tool rejects a slug" | A successful spawn can fall back from an unknown model. Check the profile's `model:` against the current catalog. Report the configured model separately from the runtime model, and verify the latter from available execution metadata. |
| A panel, such as `arena runners` or `interrogate reviewers` | One subagent per list entry. Without role settings, all seats inherit the parent model through `subagent_general`. Say that the panel had no model diversity. |
| Judge pool or cross-vendor second opinion | In pool order, skip aliases and profiles whose `model:` is absent from the current catalog. If Arena cannot identify the parent model, run the first remaining profile and report that the provider check did not run. For other cases, confirm the parent provider and use the first candidate confirmed to use a different provider (catalog or official model information). If no profile qualifies, skip that judgment and explain why. |
| Reporting a cross-vendor judgment | When runtime provider metadata is unavailable, report the configured provider if known and mark cross-vendor execution unverified. |

## setup-pstack

For role setup, follow the [Devin setup steps](../other-devin-workflows.md#setup).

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

Preserve upstream `disable-model-invocation: true`. It limits activation to the user, including slash commands. Follow the Devin trigger configuration or open the skill file when a workflow calls for it. Cursor's `paths:` has no documented Devin skill equivalent. [Devin skill triggers](https://docs.devin.ai/cli/extensibility/skills#skill-triggers).

## History

Use the native session view or exports and scope past records to the target workspace. Storage location and format depend on Devin settings. Follow the [history steps](../other-devin-workflows.md#history) when a workflow needs records.

## PR status and monitoring

Use `gh pr view` and `gh pr checks` or the forge equivalents. Use a continuous or blocking check such as `gh pr checks --watch` when monitoring is required. See the [watcher instructions](../other-devin-workflows.md#pr-monitoring) before using the bundled watcher. Report whether you checked once or watched checks through completion. Verify the PR state separately before reporting a merge.

## Worktree cleanup

Follow the [worktree cleanup playbook](../../skills/poteto-mode/playbooks/worktree-cleanup.md). Cursor transcript data from `worktree-audit.sh` cannot establish Devin usage. Check every candidate against active or pinned work and available session, subagent and worker brief records. Keep worktrees in use or whose usage is unknown.

## Visuals and media

For `/visualize`, `teach`, `ketchup` and `ketchup-video`, use session tools that can generate or capture the requested artifact. If inline display is unavailable, attach or link the artifact. If generation or capture is unavailable, report the step as unperformed and provide a short written explanation when useful.

## Cursor-only features

When a step needs one of these, put one line in your reply, `Skipped in Devin: <step>. <reason>.`, then go on to the next step. Do not stop, ask, or retry. When a later step needs what the skipped step made, such as a URL or a key, leave a placeholder and name it in the line. Never build a service, a scheduler, or an API integration to replace a skipped feature.

| Cursor | Devin |
| --- | --- |
| Cursor Automations: routines, `update_state` routine calls, `api2.cursor.sh/automations` webhooks, routine wakes, and `SendToUser` secret requests | Skip with the line. |
| The Benny automation pack in `automations/benny/` | Follow the [Benny entry skill](../../skills/benny/SKILL.md) and [Benny in Devin](devin-benny.md). |
| Bugbot | Bugbot and Devin Review comments on a GitHub PR are ordinary review threads, so triage them with the forge command that the step gives. Skip a step that starts, waits for, or configures a review bot when the PR has no check or comment from it. |
| Cursor cloud agents | `environment: "cloud"` maps to a worktree, as in Subagent fields. Skip a step that needs the cloud agent itself, such as its dashboard status or its own machine. |
| A built-in PR tool | Use the forge command that the step gives, such as `gh pr create`. That is not a skip, so write no line. |
| `/loop` until a check passes | Keep iterating in this session. `/goal <objective>` continues a run across turns, but only the user can type it. It pauses after 50 turns and some plans do not have it. When the run must outlast this turn, tell the user to start it with `/goal`. |
| `/loop` on an interval, such as `/loop 1h` | Skip with the line. Devin has no timer. Do not use cron, launchd, or a sleep loop instead. |
| Custom Mode | A skill stays in context for the rest of the session. Start a new session to work without it. |
| `cursor-team-kit`: `deslop`, `control-ui`, `control-cli` | The plugin is not installed. For `deslop`, do the cleanup pass yourself. For a control skill, drive the real interface with the session's tools: the shell for a CLI, a browser tool when the session has one, or the project's own driver. When no tool reaches the surface, the verification stays incomplete, and you say so. |
| `/create-skill` | Write `.devin/skills/<name>/SKILL.md` by hand. |
