# Set up pstack for Devin

Install the plugin, start a Devin session, and give it a task with a checkable result. Picking models or configuring an external service is not required for ordinary use.

## Install the plugin

In your terminal, run:

```sh
devin plugins install ktctakigawa/pstack-devin
```

Start a new Devin session. Plugin skills use a `pstack-devin:` prefix, such as `/pstack-devin:poteto-help`. The [Devin adapter](../harness/devin.md) explains how the plugin uses the tools available in Local and Cloud. This guide describes the Devin distribution; upstream Cursor and Claude Code installation instructions are not the setup path here.

## Run your first task

Pick something real but small, and describe it the way you would to a colleague:

```text
/pstack-devin:poteto-mode add a --json flag to this command. text output stays byte-identical. verify both.
```

The mode matches a playbook and uses its steps as the task plan. You can then type normal follow-ups. Devin keeps the loaded skill's instructions in the session; no Cursor Custom Mode key combination is needed. Start poteto-mode in each new session and say "new task" when changing subjects. See [Devin's skill documentation](https://docs.devin.ai/product-guides/skills).

Installing the plugin makes its rules and skills available. It does not start a task or activate every skill. The repository contains 59 skill entries and 22 playbooks; their presence is not proof that every workflow has been exercised in both Devin environments. The adapter names capability limits, including unsupported Cursor routine setup.

## Inspect worker choices when you need to

For a question about models, cost, or which worker handles a role, run:

```text
/pstack-devin:setup-pstack
```

[`/pstack-devin:setup-pstack`](../../skills/setup-pstack/SKILL.md) shows the native profiles or child modes available in the current environment. It changes choices only when requested. Basic workflows use the defaults in [Worker selection](../../skills/poteto-mode/SKILL.md#worker-selection), so a missing preferences file does not block a task.

Local delegation chooses a profile. The bundled implementation profile is `pstack-devin:poteto-agent`; if it is unavailable, the shared selection rules use an available native worker with the required instructions. `subagent_general` inherits the parent model. `subagent_explore` and unpinned custom profiles use the host's default subagent model. `auto` and `inherit-parent` select `subagent_general` in Local; they are not model IDs. A profile's name alone does not establish which model ran.

Cloud does not load plugin `agents/` profiles. It can use the child/session tools already exposed in that environment, with the relevant instructions included. If those tools are absent, pstack reports the limitation instead of asking you to register an API, set up Cloud Automations, or build a replacement worker service.

Host-managed role settings take precedence. If you explicitly want saved pstack preferences and the host does not manage them, setup can use `~/.config/devin/pstack-models.md`. This is a small preferences file read by the skills, not a native Devin configuration file or a model router. Follow the host's reload requirements after a change; a saved setting alone does not prove a worker used it.

## Give the agent a way to verify the result

Use the project's existing tests and app driver first. When no repeatable app check exists, run [`/pstack-devin:create-verification-skill`](../../skills/create-verification-skill/SKILL.md). It creates `.agents/skills/verify-<app>/`, or uses the project's existing supported `.devin/skills/` location, and proves one real feature before calling the skill ready. If the required browser, terminal, or other driver is unavailable, it reports the missing proof.

For a concurrency rule or another property that ordinary tests rarely reach, [`/pstack-devin:create-formal-verification-skill`](../../skills/create-formal-verification-skill/SKILL.md) can create a bounded check. Both are optional, task-specific additions. [Verify and ship](./06-verify-and-ship.md) explains when each is useful.

## Keep the cost in check

Additional workers and review panels add work. Use a small panel, select only models and profiles the host actually offers, and reserve the full workflow for tasks that benefit from it. If the available reviewers share a model, the result can still be independently reviewed, but it is not a verified cross-vendor panel. Setup reports that limitation without provisioning another service.

Next: [Route work through `/pstack-devin:poteto-mode`](./02-poteto-mode.md).
