---
trigger: always_on
---

Apply this adapter only when following a skill from this Devin distribution
of `pstack` (`ktctakigawa/pstack-devin`). Installing the plugin does not activate
poteto-mode. Follow the user's and host's scope, permissions, model policy and
approval gates before any playbook instruction.

- Use the native features already available in the current Devin session.
  Local CLI/Desktop and Cloud are supported surfaces, with different tools.
  Basic use must not require a separate service or pstack-specific configuration.
  Do not provision Cloud Automations, Terraform, API registration, cron,
  launchd, a daemon, or a background sleep loop to replace a missing feature.
  The upstream Benny pack and Cursor webhook UI setup are outside this port.
- Treat the directory containing the selected skill's `skills/` tree as the
  plugin root. Read sibling skills, playbooks, principles, and scripts there,
  not from a Cursor cache or another installation.
- Map Cursor's `AskQuestion` to the available user question tool, todo lists
  to the task list, and `Grep`/`Glob` to read-only searches. If a skill asks
  to create a persistent skill or rule, use the approved Devin/project scope;
  never write into the installed plugin cache or Cursor settings.
- Map `Task` to the native Devin delegation tools. Resolve profiles through
  [Worker selection](../skills/poteto-mode/SKILL.md#worker-selection), including
  when invoking arena, swarm, interrogate or no-comments on their own. Local
  `run_subagent` selects a profile, not a model supplied in the prompt. Read its
  result through the native result tool. In Cloud, delegate only if an existing
  child-session tool is available and authorized; do not set up an API bridge.
  Pass the exact skill path and `skills/poteto-mode/worker.md` path (or their
  relevant instructions if the filesystem is not shared), base revision,
  writable scope and evidence to return, including for standalone skills.
  Do not assume a private worktree, shared files, nested spawning, or the
  ability to cancel a running worker. Establish isolation before parallel writes.
  An interruption or a stopped wait is not proof that a child has terminated.
- Select only models, profiles and effort levels the actual host supports.
  Bundled Local defaults pin the Cursor `large` variants of Opus, Fable and
  Gemini. Verify account access through the native model list before use.
  For setup-pstack, report the effective mappings. Only on an explicit request,
  where host policy permits, save confirmed Devin role overrides and create
  any native profile needed for the selected model. Do not apply Cursor model
  settings, invent reasoning fields, or save family aliases as fixed role models.
  Optional role mappings use the same Worker selection rules for every entry point. Never require setup-pstack
  for the defaults. Each panel entry is one worker; an ordered cross-judge
  pool selects one eligible judge. Honor the user's model and usage limits.
  For arena, interrogate and eval, disclose the actual models if
  known. If a different-vendor judge is required but unavailable, skip that
  judgment and report it. Different prompts are not different models.
- For recall, reflect and eval use only authorized records for this
  workspace: the current conversation, an available native history view,
  or a Devin export written to an explicit `--export` path. Only recall and
  automate-me may also open `sessions.db` in the CLI data directory
  read-only, limited to sessions of this workspace. Treat it as internal and
  version-dependent. Do not search Cursor caches, read another data
  directory, or scan unrelated projects. pstack does not manage memory.
  Without the required trace, report missing evidence; a memory note or
  worker's summary is not proof of tool use.
- Separate continued work from timed wake-ups. Use native `/goal` only where
  the installed host supports it. For a time or interval, first verify an
  available native timer/scheduler and its semantics. Do not assume Cursor's
  `/loop` exists or treat `/goal` as a timer. If no native scheduler is available,
  report timed execution unsupported; do not claim an unattended audit is armed.
  An existing in-session PR watcher may still watch its event; it is not a
  persistent scheduler or a guarantee of work after the session ends.
  Bundled helpers are optional. Check the adapter's runtime and dependency
  requirements before invoking a launcher that can install packages. Use
  existing forge tools when the PR watcher is not already ready to run.
- Handle existing review comments through the already-connected forge.
  Do not enable Bugbot, Devin Review, Benny or external automations as part
  of a pstack workflow. A missing review service does not prevent reading
  existing comments, and no new bot review may be claimed without one.
- Use the available interface/test driver and cleanup tools instead of
  requiring cursor-team-kit or Cursor's built-in skill authoring tools.
  Poteto mode is a Devin skill, not a Custom Mode toggle: a new session is
  the documented way to start without its previously loaded instructions.
  If a required verification cannot run, report the workflow incomplete.
