# pstack for Devin

An unofficial Devin port of [Lauren Tan's pstack for Cursor](https://github.com/cursor/plugins/tree/main/pstack), maintained by [ktctakigawa](https://github.com/ktctakigawa). This is not an official Cursor or Cognition distribution.

pstack provides reusable workflows for understanding code, comparing designs,
implementing changes and verifying the result. This port uses the native
features available in your Devin session. It does not require a separate
automation service or infrastructure setup.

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

Installing the plugin does not activate poteto-mode. Basic use does not require
`/pstack:setup-pstack`; run it to inspect or change the models assigned to roles,
including creating a native profile for another available model. Invoked skills
remain in the conversation,
so start a new session when you want to work without poteto-mode.

## What this port uses

| Workflow | Native route | Boundary |
| --- | --- | --- |
| Skills, rules and task steps | Devin's plugin and session tools | Available on Local and Cloud, subject to host support. |
| Parallel tasks and reviews | Existing subagent profiles and background execution | Each writer needs an isolated output. Confirm completion or cancellation for each worker. |
| Model selection | Cursor's `large` model defaults in Local; optional per-role choices | Local model access depends on the account. Different prompts on one model do not provide a different-vendor review. |
| Cloud work | The CLI's supported Cloud workflow, or an already-available child-session tool on an already-running Cloud session | Cloud workers receive their own instructions and checkout details. A running Cloud worker can use its native child-session capability. For the CLI's non-interactive workflow, see the Devin execution guide; local custom profiles and model preferences do not carry over. |
| Recall and evaluation | Current conversation, native history tools, or a Devin export written with `--export <path>`; recall and automate-me can also read this workspace's sessions from the local `sessions.db`. pstack does not manage memory; Agent Memory is an index | Missing history or child tool traces remain missing evidence. Memory never proves tool use. |
| Continued work | Native goal continuation, where supported | A goal is not a timed wake-up and does not promise unlimited execution. |
| Timed or recurring work | A native scheduler only when the installed host actually exposes one | Otherwise unsupported; the plugin does not create a replacement scheduler. |
| PR follow-up | Existing forge access and comments; the bundled watcher when already ready to run | No required watcher installation or activation of a new bot review service. |

The [Devin execution guide](docs/harness/devin.md) explains the tool mappings,
model choices and limitations. Standalone skills follow the same rules as
poteto-mode.

With the bundled Local defaults, implementation, judgment, and prose use
Claude Opus 5.5 XHigh Fast. Swarm workers and verification use Opus 5.5 High
Fast. Comparison and review panels use Fable 5.2 High, Opus 5.5 High Fast,
and Gemini 4 Neon XHigh. These are Cursor's `large` defaults, subject to
account availability. Optional profiles also pin GPT-6.2 Sol XHigh Thinking
Fast, GPT-6.2 Astra XHigh Thinking Fast, SWE-2.1 Ultrafast XHigh,
and SWE-2 Max, so a parent running SWE or Opus can delegate to those exact
models. Use `/pstack:setup-pstack` to choose another budget or override
individual roles. Each worker has its own model usage. Fast variants can have
different rates.

Cloud Automations, the upstream Benny Slack automation pack and Cursor webhook
dashboards are outside this port. Bugbot and Devin Review setup is also outside
its scope; existing authorized review comments can still be handled. Installing
pstack does not provision Terraform, API registrations, cron jobs, daemons or
other supporting services.

## Learn the workflows

Use the [guide](docs/guide/README.md) or ask
`/pstack:poteto-help` for a task-specific prompt. The
[skill catalog](skills/poteto-help/SKILL.md) covers the bundled workflows and
principles. The [original upstream README](https://github.com/cursor/plugins/blob/main/pstack/README.md)
documents the Cursor distribution; its installation and host-specific features
do not apply to this port.

Source inspection is not proof of runtime support. Not all workflows have been
exercised on Devin Local and Cloud; a missing model, tool, trace or verifier must
be reported rather than counted as a successful step.

## Upstream and maintenance

The default branch, `main`, is the Devin distribution. The `cursor` branch
mirrors the official `pstack/` directory. The hourly sync updates **only the
mirror**; it does not update installed plugins or schedule user tasks.
[Compare the current branch tips](https://github.com/ktctakigawa/pstack-devin/compare/cursor..main)
to inspect the port. The open comparison PR is not intended to be merged into
`cursor`; changes to this port target `main`.

[Maintenance and verification](docs/other-devin-port.md) ·
[Contributing](docs/other-contributing.md) ·
[Reporting security issues](docs/other-security.md) ·
[MIT license and upstream copyright](LICENSE)
