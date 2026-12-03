---
trigger: always_on
---

Apply this adapter only when following a skill from `pstack-devin`. Installing
the plugin does not activate poteto-mode. Follow the user's and host's scope,
permissions, model policy and approval gates before any playbook instruction.

- Treat the directory containing the selected skill's `skills/` tree as the
  plugin root. Read sibling skills, playbooks, principles, and scripts there,
  not from a Cursor cache or a different installed copy named `pstack`.
- Map Cursor's `AskQuestion` to the available user question tool, todo lists
  to the task list, and `Grep`/`Glob` to read-only searches. If a skill asks
  to create a persistent skill or rule, use the approved Devin/project scope;
  never write into the installed plugin cache or Cursor settings.
- Map `Task` to an authorized Devin worker. Locally use an available profile;
  in Cloud, delegate only if child sessions are available and authorized.
  Pass the exact skill path (or its relevant instructions if the filesystem
  is not shared), base revision, writable scope and evidence to return.
  Do not assume a private worktree, shared files, nested spawning, or the
  ability to cancel a running worker. Establish isolation before parallel writes.
- Select only models, profiles and effort levels the actual host supports.
  For setup-pstack, report the effective mappings. Only on an explicit request,
  where host policy permits, save confirmed Devin role overrides. Do not apply
  Cursor model settings. For arena, interrogate and eval, disclose the actual models if
  known. If a different-vendor judge is required but unavailable, skip that
  judgment and report it. Different prompts are not different models.
- For recall, reflect and eval use only authorized transcripts for this
  workspace. Without the required trace, report missing evidence; a memory
  note or worker's summary is not proof of tool use.
- Do not treat goal continuation as a timed `/loop`, implement a webhook
  using Cursor credentials, or enable Benny, Bugbot or Custom Modes. Use an
  available equivalent only when authorized; otherwise name the skipped
  step. If a required verification cannot run, report the workflow incomplete.
