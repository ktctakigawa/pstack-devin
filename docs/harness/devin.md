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

The plugin includes these Local profiles. Check account access with
`devin models list --format json` or the installed native model list before
selecting one; installation alone does not establish model access.

| Profile | Configured model | Default use |
| --- | --- | --- |
| `pstack:poteto-agent` | `swe-2-max` | Implementation, judgment, and prose |
| `pstack:poteto-opus` | `opus` | Comparison and review panels; eligible cross-judge |
| `pstack:poteto-codex` | `codex` | Comparison and review panels; eligible cross-judge |
| `pstack:poteto-gemini` | `gemini` | Comparison and review panels; eligible cross-judge |

Any role can select another available profile. The three family aliases are
documented by Devin and track the latest family versions; they do not pin an
exact version or reasoning level. Distinguish the configured alias, a resolved
identifier from model discovery, and a runtime-confirmed model. The CLI's
subagent panel does not currently display the effective model. Resolve a
missing or rejected selection through Worker selection and report the fallback.
`auto` and `inherit-parent` select the native parent-inheriting profile in
Local; omitting a custom profile's `model:` does not guarantee inheritance.

For `/arena`, `/interrogate` and evaluation, the default Local panel has one
Opus, one Codex, and one Gemini worker, subject to model availability and the
user's usage limits. A configured panel runs one worker per entry, even when
entries repeat; concurrency limits control batching. The cross-judge pool is
ordered Opus, Gemini, Codex and selects only one available worker from a known
vendor different from the parent's. A same-model panel can provide independent
attempts, but cannot count as a different-vendor check. If a required model mix
or judge is unavailable, report the gap rather than treating it as a pass.

`/pstack:setup-pstack` can assign these profiles to other roles and create a
native Local profile with a verified `model:` for another selected model. For
example, ask it to use Opus for implementation and SWE for verification. The
same role mapping applies to standalone skills and poteto-mode. Custom profiles
use Devin's standard agent directories; no external router or service is needed.

### Differences from Cursor's model defaults

Role-specific model selection and independent model panels are supported by
these instructions. Their defaults are intentionally different: implementation
stays on SWE, verification inherits the parent, and the panel uses Codex where
Cursor's current panel uses Fable. Setup can select available Opus models for
implementation and verification and available Fable/Opus/Gemini models for
panels. It must detect a real Fable identifier rather than assume an alias.
Fable and Opus share a vendor, so one cannot cross-judge the other as a different
vendor. Every worker consumes its own model usage; choosing a different mix can
change credit or quota use.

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

Use the current conversation, the native session/history tools available to
the host, or a transcript the user has supplied for this workspace. Local
`devin --export <path>` writes a conversation after each turn; it is an optional
way to collect a record, not an automatic index of all past sessions. Do not
assume an export contains every child's tool trace. If an evaluation needs a
missing trace, report that evidence as unavailable. Memory and a parent's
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
references were checked on 2026-12-04; a static source review is not a live
Devin execution test.

- [CLI commands and transcript export](https://docs.devin.ai/cli/reference/commands)
- [Subagent profiles, model selection and cancellation](https://docs.devin.ai/cli/subagents)
- [Available models](https://docs.devin.ai/cli/models)
- [Plugin surfaces and rules](https://docs.devin.ai/cli/extensibility/plugins/overview)
- [Skills and session context](https://docs.devin.ai/product-guides/skills)
- [CLI changelog: goal continuation and removal of the old loop command](https://docs.devin.ai/cli/changelog/stable)
