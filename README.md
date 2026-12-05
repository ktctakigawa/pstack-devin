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

The skills, the agents and the guide are generated from Cursor's pstack and keep its text. Each skill that uses a Cursor name starts with one added line that sends Devin to the [Devin adapter](docs/harness/devin.md). The adapter maps every Cursor name to Devin: tools, subagent fields, models, paths, history and Cursor-only features. Upstream uses the same method for Claude Code.

So a skill can say `Task`, `/loop` or `claude-opus-5-5-xhigh-fast`. Devin reads those through the adapter.

## What differs from Cursor

| Topic | In Devin |
| --- | --- |
| Surface | Devin Local, which is the CLI and Devin Desktop. Devin Cloud sessions are untested, so the plugin loads in Local only. |
| Models | Every role runs on the parent session's model. Nothing in the plugin pins a model. `/pstack:setup-pstack` can pin a model per role. |
| Model diversity | A review panel on one model has no model diversity, and the skills say so in their report. A cross-vendor judge needs a role you pinned to another vendor's model. |
| Parallel writers | Devin does not isolate a subagent's checkout. Each writer gets its own Git worktree. |
| History | `devin --export <path>` records a run. Devin has no transcript folder. |
| Continued runs | You start a long run with `/goal`. Devin has no timer, so interval checks are skipped. |
| Cursor-only features | Cursor Automations, the Benny automation pack, webhook dashboards and `cursor-team-kit` are skipped with a one-line note. |

The plugin does not set up a service, a scheduler or an API integration.

## Learn the workflows

Use the [guide](docs/guide/README.md) or ask `/pstack:poteto-help` for a task-specific prompt. The guide is upstream's text, so its commands appear without the `pstack:` prefix. The [original upstream README](https://github.com/cursor/plugins/blob/main/pstack/README.md) documents the Cursor distribution.

Not every workflow has been run on Devin. A skill reports a missing model, tool, trace or verifier, and does not count that step as done.

## Upstream and maintenance

`main` is the Devin distribution. The `cursor` branch mirrors the official `pstack/` directory, and an hourly job updates only that mirror. To take an upstream release, run `node scripts/generate-devin-tree.mjs` on a branch off `main` and open a pull request. Do not edit `skills/`, `agents/` or `docs/guide/` by hand. A check fails when they differ from the generator's output.

[Maintenance and verification](docs/other-devin-port.md) · [Contributing](docs/other-contributing.md) · [Reporting security issues](docs/other-security.md) · [MIT license and upstream copyright](LICENSE)
