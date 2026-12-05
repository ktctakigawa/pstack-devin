# Running pstack on Devin

Install the plugin, start a session, and invoke `/pstack:<name>`.
Use the native tools the current Devin surface actually exposes. There is no
required automation service, infrastructure deployment or model setup step.
The [execution rules](../../rules/pstack-devin.md) apply to individual skills,
playbooks and delegated work, even without invoking poteto-mode first.

## Tools and delegation

| Upstream instruction | Devin route | Limit |
| --- | --- | --- |
| Questions, todo lists, file searches | The session's native question, task-list and search tools | Follow the host's permissions and available tool set. |
| `Task` and background workers | Local `run_subagent` with an available profile; native result reading | A prompt cannot select a different model by itself. Background workers can use only already-approved tools. |
| Cloud workers | `devin --cloud -p` from a Local worker using the current Cloud setup, or the already-available child-session tool on an already-running Cloud session | Do not create an API integration or Cloud Automation to obtain a missing tool. Non-interactive Cloud starts use the Cloud defaults for OS and model; a selected profile or model cannot be assumed to carry over. |
| Per-role models | Bundled model profiles, [Worker selection](../../skills/poteto-mode/SKILL.md#worker-selection), and optional `/pstack:setup-pstack` | Local profiles choose models with `model:`. Model access depends on the account. In Cloud, interactive `/model` can select a supported model; `devin --cloud -p` cannot be counted on to apply a local `--model` selection or profile. |
| Separate writable outputs | Native isolation when offered, or separate Git worktrees for the task | Assign and verify each worker's location before concurrent writes. Separate conversations do not imply separate checkouts. |
| Cancel or pause | Native cancellation when available, followed by each worker's terminal status | Stopping a parent turn or its wait does not prove the child stopped. Otherwise report which stops are unconfirmed. |
| UI/CLI proof and cleanup | Available native interface tools, project drivers and cleanup checks | Missing required live proof remains an incomplete gate. Do not require cursor-team-kit. |

Local workers receive exact skill and worker file paths. Cloud children receive
the relevant instructions or their own installed copy at the same revision,
plus the repository, base revision, writable scope and expected evidence.
Plugin `agents/` profiles load in Local only; supply the requested profile's
instructions to a Cloud child, including Comment Sicko for `/no-comments`.
Do not assume shared files or nested spawning.

## Models without required setup

The bundled Local defaults follow Cursor's `large` role mapping. Check account access with
`devin models list --format json` or the installed native model list before
selecting one; installation alone does not establish model access.

| Profile | Configured model | Default use |
| --- | --- | --- |
| `pstack:poteto-agent` | `claude-opus-5-5-xhigh-fast` | Implementation, judgment, and prose |
| `pstack:poteto-opus` | `claude-opus-5-5-high-fast` | Swarm, verification, comparison and review panels, cross-judge pool |
| `pstack:poteto-fable` | `claude-fable-5-2-high` | Comparison and review panels |
| `pstack:poteto-gemini` | `gemini-4-neon-xhigh` | Comparison and review panels, cross-judge pool |
| `pstack:poteto-sol` | `gpt-6-2-sol-xhigh-priority` | Optional alternative implementation or panel worker |
| `pstack:poteto-astra` | `gpt-6-2-astra-xhigh-priority` | Optional alternative implementation or panel worker |
| `pstack:poteto-swe-lightning` | `swe-2-1-xhigh-lightning` | Optional high-cost ultrafast implementation or panel worker |
| `pstack:poteto-swe-2-max` | `swe-2-max` | Optional alternative implementation or panel worker |

The Sol, Astra, and SWE profiles are not assigned to any role by default. They
make those exact models selectable independently of the parent model. Sol and
Astra can provide a different-vendor panel or cross-judge when the parent is
not OpenAI. Any role can select another verified profile. Persistent pstack role assignments use exact model identifiers, not family aliases that drift to later versions. Distinguish a configured identifier from a runtime-confirmed model. The CLI's subagent panel does not currently display the effective model. Resolve a missing or rejected selection through Worker selection and report the fallback.
`auto` and `inherit-parent` select the native parent-inheriting profile in
Local; omitting a custom profile's `model:` does not guarantee inheritance.

For `/arena`, `/interrogate` and evaluation, the default Local panel has one
Fable, one Opus, and one Gemini worker, subject to model availability and the
user's usage limits. A configured panel runs one worker per entry, even when
entries repeat; concurrency limits control batching. The cross-judge pool is
ordered Opus, Gemini and selects only one available worker from a known
vendor different from the parent's. A same-model panel can provide independent
attempts, but cannot count as a different-vendor check. If a required model mix
or judge is unavailable, report the gap rather than treating it as a pass.

`/pstack:setup-pstack` can assign these profiles to other roles and create a
native Local profile with a verified `model:` for another selected model. The
same role mapping applies to standalone skills and poteto-mode. Custom profiles
use Devin's standard agent directories; no external router or service is needed.

### Reasoning budgets and Cloud availability

Fable and Opus share a vendor for cross-judge selection. Every worker consumes
its own model usage; choosing a different mix can change credit or quota use.

[Setup pstack](../../skills/setup-pstack/SKILL.md) offers the Cursor role
mapping with `large`, `medium`, and `small` budgets in Local. For example, on
`large`, Opus implementation uses XHigh Fast, the Opus panel seat uses High
Fast, and the Gemini 4 Neon seat uses XHigh standard. `medium` and `small` lower
each seat by one and two effort levels respectively.

Setup selects the exact identifier from Devin's model catalog and pins it in a
native profile's `model:`. For example, `claude-opus-5-5-xhigh-fast` pins both
XHigh and Fast. Other families can use different identifiers for their speed
tiers. Availability varies by account, and setup asks before saving a
substitution. The Local profiles apply to CLI/Desktop; Cloud child sessions
only expose their own supported modes. Catalog and profile checks are separate
from live worker launch, effective model selection, and result collection.

## History and session state

Keep three kinds of record separate.

- Raw execution records are the current conversation, native session/history
  tools, or a transcript the user has supplied for this workspace. In Cloud,
  read child sessions through the native history tools when they are accessible.
  In Local, pick the source by what the skill needs:
  - A run that will be audited (eval, show-me-your-work, unattended work):
    launch it with `devin --export <path>`. The CLI writes the conversation to
    that path in ATIF after each turn. A session started without the flag
    leaves no export.
  - One earlier session (session-pickup): use the native session view or a
    user-supplied export first. When the original working directory is known,
    run `devin list --format json` there to find the session id. Otherwise use
    the interactive `devin --resume` picker, which lists all sessions. An
    export is written only after a turn completes; resuming alone does not
    create one. Do not add a turn only to create an export unless the user
    authorizes that write. If no usable history or export exists, report the
    trail as unavailable.
  - Many earlier sessions (recall and automate-me only): no documented bulk
    export exists. These two skills may open `sessions.db` in the CLI data
    directory read-only (`~/.local/share/devin/cli/` on macOS and Linux,
    honoring `XDG_DATA_HOME`; `%APPDATA%\devin\cli\` on Windows) and read only
    sessions whose working directory is the active workspace. Its schema is
    internal and version-dependent. If it cannot be read as expected, report
    the history as unavailable.

  Always pass `--export` an explicit path. Do not depend on a default export
  location, read another data directory, or scan other projects.
- Review evidence is the artifact a reviewer can rerun or inspect: command
  output, screenshots, files, commits, PRs, attachments, and `decisions.tsv`.
- Agent Memory is a durable index of lessons, preferences, reusable commands,
  and links to source sessions. The host owns it. pstack does not create,
  store, or sync memory, and needs no memory directory in the repository. Use
  memory to find evidence. Never treat it as evidence that an operation ran.

Do not assume an export contains every child's tool trace. A tool call without
its outcome does not confirm the operation. If a child execution record is
missing or inaccessible, mark that operation `UNVERIFIED`. Memory and a parent's
summary cannot prove which tools a child ran.

Invoked skills remain in the session context. Invoke poteto-mode at the start
of a dedicated session; start a new session to work without those instructions.
Calling another skill does not unload the previous one.

## Continuing work and scheduling

Use native goal continuation for an objective such as getting tests to pass,
only when the installed version and account support it. `/goal` continues work
across turns; it does not mean "wake in an hour." The cited CLI changelog records
a 50-turn pause and plan restrictions, so do not promise unlimited continuation.

For a timed or recurring request, check the installed help or exposed tools
for a native scheduler and verify what it can keep alive. If present, use its
supported operation and retain its confirmation. If absent, state that timed
execution is unsupported in this session. Do not replace it with Cloud
Automations, Terraform, API calls, cron, launchd, a daemon or a sleep loop.
The bundled PR watcher is optional. It requires Bun, and its launcher installs
dependencies when they are absent or stale. Inspect
[`scripts/bootstrap.ts`](../../skills/poteto-mode/scripts/bootstrap.ts) before
invoking the launcher; use it only when the existing runtime and dependency
state already satisfy those checks. Otherwise use the already-available forge
commands or tools for status, checks and review threads. Do not install a
runtime or write dependencies into the plugin cache just to obtain watching.
Report continuous observation unavailable if the existing tools cannot supply
it. A running watcher does not keep a local session alive when the machine
sleeps or exits.

## Features outside this port

- Cloud Automations and the upstream Benny Slack automation pack are not set
  up by this plugin. Their presence in the upstream source is not support.
- Cursor webhook dashboards (`/make-bot-ui`) are unsupported on Devin. Do not
  create a replacement service as a fallback.
- Bugbot and Devin Review service setup is out of scope. Babysit can act on
  existing authorized PR comments; it does not configure or trigger a new
  review service.

If one of these features is mandatory for the requested workflow, report the
missing capability. Continue only the independent, authorized work that can
still meet its own checks. Do not mark a required skipped step as complete.

## Official references

The installed version and host policy determine what is available. These
references were checked on 2026-12-05; a static source review is not a live
Devin execution test.

- [CLI commands and transcript export](https://docs.devin.ai/cli/reference/commands)
- [Devin Memory and Dreaming](https://docs.devin.ai/product-guides/memory)
- [Agent Memory Repo](https://cognition.com/agent-memory-repo)
- [Subagent profiles, model selection and cancellation](https://docs.devin.ai/cli/subagents)
- [Available models](https://docs.devin.ai/cli/models)
- [Plugin surfaces and rules](https://docs.devin.ai/cli/extensibility/plugins/overview)
- [Skills and session context](https://docs.devin.ai/product-guides/skills)
- [CLI changelog: goal continuation and removal of the old loop command](https://docs.devin.ai/cli/changelog/stable)
