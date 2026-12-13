# pstack for Devin

An unofficial Devin port of [Lauren Tan's pstack for Cursor](https://github.com/cursor/plugins/tree/main/pstack), maintained by [ktctakigawa](https://github.com/ktctakigawa). This is not an official Cursor or Cognition distribution.

pstack provides reusable workflows for understanding code, comparing designs, implementing changes and verifying the result.

## Install and start

```sh
devin plugins install ktctakigawa/pstack-devin
```

Start a new Devin session, then enter:

```text
/pstack:poteto-help
```

To use the workflow for a task:

```text
/pstack:poteto-mode fix the duplicate export rows. reproduce the bug, then fix and verify.
```

Installing the plugin does not activate poteto-mode. An invoked skill stays in the conversation, so start a new session to work without it.

## How the port works

The skills, agents and guide are generated from Cursor's pstack. Each imported skill and agent points to the [Devin adapter](docs/harness/devin.md) before the workflow begins. It maps tools, model roles, paths and Cursor-only features. Skills link to [task-specific procedures](docs/other-devin-workflows.md) when they need them. Upstream uses the same method for Claude Code.

So a skill can say `Task`, `/loop` or `claude-opus-5-5-xhigh-fast`. Devin reads those through the adapter.

## What differs from Cursor

| Topic | In Devin |
| --- | --- |
| Surface | Devin Local, which is the CLI and Devin Desktop. Devin Cloud sessions are untested, so the plugin loads in Local only. |
| Models | `subagent_general` uses the parent model. `subagent_explore` and a custom profile without a model pin use Devin's default subagent model. `/pstack:setup-pstack` can configure a pinned profile per role. |
| Model diversity | A review panel on one model has no model diversity, and the skills say so in their report. Configure judge profiles for provider diversity. Arena can still judge when the parent model is unknown and reports the unchecked provider comparison. |
| Parallel writers | Devin does not isolate a subagent's checkout. Each writer gets its own Git worktree. |
| History | Prefer Devin's workspace-scoped session view or an existing export. `devin --export <path>` writes each completed turn. See [History](docs/other-devin-workflows.md#history) for earlier runs. |
| Continued runs | You start a long run with `/goal`. Devin has no timer, so interval checks are skipped. |
| Cursor-only features | Cursor Automations, webhook dashboards and `cursor-team-kit` are skipped with a one-line note. |
| Benny | Run the [Benny workflow](#benny) on demand. |

The plugin does not set up a service, a scheduler or an API integration.

## Benny

Run `/pstack:benny` or explicitly ask to “run benny” in Devin Local. Benny reads the configured Slack channel once, lists reports for triage or follow-up, and handles only the reports you select. A help question leaves the channel unread.

Provide a Slack connection that can read the channel and threads and post threaded replies as the configured triage user. Set up your [Benny configuration](docs/harness/devin-benny.md#setup) before the run. Live Slack use from Devin Local is unverified.

The [Benny journal](docs/harness/devin-benny.md#local-journal) requires Node.js 22 or later and coordinates sessions that share the same private state directory.

## Learn the workflows

Use the [guide](docs/guide/README.md) or ask `/pstack:poteto-help` for a task-specific prompt. The guide is upstream's text, so its commands appear without the `pstack:` prefix. The [original upstream README](https://github.com/cursor/plugins/blob/main/pstack/README.md) documents the Cursor distribution.

Not every workflow has been run on Devin. A skill reports a missing model, tool, trace or verifier, and does not count that step as done.

## Upstream and maintenance

`main` is the Devin distribution. The `cursor` branch mirrors the official `pstack/` directory, and a GitHub Actions job is scheduled to check for upstream changes every hour. See [how to verify the sync history](docs/devin-port.md#checking-mirror-sync). To take an upstream release, run `node scripts/generate-devin-tree.mjs` on a branch off `main` and open a pull request. Do not edit `skills/`, `agents/`, `docs/guide/` or `automations/` by hand. A check fails when they differ from the generator's output.

[Maintenance and verification](docs/devin-port.md) · [Contributing](.github/CONTRIBUTING.md) · [Reporting security issues](.github/SECURITY.md) · [MIT license and upstream copyright](LICENSE)
