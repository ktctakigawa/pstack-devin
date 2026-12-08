# Devin workflow details

## Setup

`/pstack:setup-pstack` is optional. Follow the setup skill with these Devin adjustments. See [Paths](harness/devin.md#paths) for the user config directory.

- Catalog. Run `devin models list --format json` and verify each pinned model against its `model_uid` values before saving.
- Defaults. Every role defaults to `inherit-parent`. A Cursor default slug is a choice only when the catalog lists the same `model_uid`.
- Reload. Read the saved budget and role values from `pstack-models.md`. For each saved profile name, including every panel seat, open its definition in the Devin user config directory's `agents/` and read `model:` before checking the catalog or adjusting effort. Treat `inherit-parent` and `auto` as aliases. Skip Cursor's legacy slug migration for Devin role files.
- Budget. The budget step applies only to a role with a pinned model. Pick the `model_uid` of the same family at the target effort from the catalog. Never build an identifier by hand.
- Write. Reuse a saved profile when its `model:` still matches the selected model. For a new pin, use a matching profile or create `pstack-<model_uid>.md` under the Devin user config directory's `agents/` with `name: pstack-<model_uid>`, `model: <model_uid>`, a one-line `description`, and a body that tells the worker to read the adapter and the files named in its brief. Reuse that filename only when the existing definition matches. Save `pstack-models.md` without frontmatter, with the comment lines, `# defaults: 3`, `# budget`, and one line per role. Store the profile name, `inherit-parent`, or `auto` in each role entry. Never write inside `<pstack>`.
- Confirm. A new profile is available in the next session.

## History

Pick the source by what the skill needs. Read only this workspace's sessions.

| Need | Source |
| --- | --- |
| The current run, for an audit or an evaluation | Start with `devin --export <path>`, using an explicit writable path to make the ATIF export easy to locate. The CLI writes after each completed turn. [The flag accepts an omitted path](https://docs.devin.ai/cli/reference/commands) and then uses a default. In-session `/export` shows export information. |
| One earlier session | Use the native session view or a user-supplied export first. When the original working directory is known, run `devin list --format json` there to find the session id. Otherwise use the interactive `devin --resume` picker, which lists all sessions. An export is written only after a turn completes; resuming alone does not create one. Do not add a turn only to create an export unless the user authorizes that write. If no usable history or export exists, report the trail as unavailable. |
| Many earlier sessions, for example in `recall` or `automate-me` | Start with the native history view or supplied exports. If necessary and authorized, use the existing local store read-only and filter records by the target workspace before reading conversation content. If the format, schema or workspace association cannot be verified, report the history as unavailable. |

For SQLite on macOS and Linux, look for `sessions.db` in `$XDG_DATA_HOME/devin/cli/`, or `~/.local/share/devin/cli/` when unset. `DEVIN_SESSIONS_DIR` can move the database. `DEVIN_SESSION_STORE=files` selects an experimental file-backed store, so a SQLite database may be absent. On Windows, start with native history or exports and check the installed build's settings before assuming a store path. See the [CLI release notes](https://docs.devin.ai/cli/changelog/stable). When storage inspection needs shell or SQLite, use the parent or a shell-capable profile with a read-only brief and a read-only database connection. `subagent_explore` lacks those tools.

When a parent export lacks a subagent's tool calls, mark its operations `UNVERIFIED`. A summary or a memory note never proves that a tool ran. pstack does not create, store, or sync memory.

## PR monitoring

The bundled `watch-pr` can install dependencies and write an install key under its own `node_modules/`. For Devin runs, leave the installed plugin untouched. If the bundled watcher is needed, copy the whole `skills/poteto-mode/scripts/` directory with its dependencies to an approved writable location. Check that Bun is available and that dependencies can be installed there if needed. With `--sandbox`, confirm the destination is the workspace or has a granted `Write(...)` scope. If the watcher needs to install or record data where writes are blocked, use the forge commands instead.
