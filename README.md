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
/pstack-devin:poteto-help
```

To use the workflow for a task:

```text
/pstack-devin:poteto-mode fix the duplicate export rows. reproduce the bug, then fix and verify.
```

Installing the plugin does not activate poteto-mode. Basic use does not require
`/pstack-devin:setup-pstack`; run it only if you want to inspect or change the
available role-to-profile choices. Invoked skills remain in the conversation,
so start a new session when you want to work without poteto-mode.

## What this port uses

| Workflow | Native route | Boundary |
| --- | --- | --- |
| Skills, rules and task steps | Devin's plugin and session tools | Available on Local and Cloud, subject to host support. |
| Parallel tasks and reviews | Existing subagent profiles and background execution | Each writer needs an isolated output. Confirm completion or cancellation for each worker. |
| Model selection | Available models and native worker profiles | Different prompts on one model do not provide a different-vendor review. |
| Cloud work | The CLI's supported Cloud workflow or an already-available child-session tool | Cloud children receive their own instructions and checkout details; Local custom profiles do not load there. |
| Recall and evaluation | Current conversation, native history tools or a supplied Devin export | Missing history or child tool traces remain missing evidence. |
| Continued work | Native goal continuation, where supported | A goal is not a timed wake-up and does not promise unlimited execution. |
| Timed or recurring work | A native scheduler only when the installed host actually exposes one | Otherwise unsupported; the plugin does not create a replacement scheduler. |
| PR follow-up | Existing forge access and comments; the bundled watcher when already ready to run | No required watcher installation or activation of a new bot review service. |

The [Devin execution guide](docs/harness/devin.md) explains the tool mappings,
model choices and limitations. Standalone skills follow the same rules as
poteto-mode.

Cloud Automations, the upstream Benny Slack automation pack and Cursor webhook
dashboards are outside this port. Bugbot and Devin Review setup is also outside
its scope; existing authorized review comments can still be handled. Installing
pstack does not provision Terraform, API registrations, cron jobs, daemons or
other supporting services.

## Learn the workflows

Use the [guide](docs/guide/README.md) or ask
`/pstack-devin:poteto-help` for a task-specific prompt. The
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
