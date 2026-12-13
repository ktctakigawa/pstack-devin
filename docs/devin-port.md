# Devin distribution

`main` is the installable Devin distribution. Its skills are invoked as `/pstack:<skill>`, and the install source is `ktctakigawa/pstack-devin`.

## Branches

`cursor` contains exactly the Git tree at `cursor/plugins:<revision>:pstack`. Each mirror commit records its source in an `Upstream-Commit` trailer. The **Mirror official Cursor pstack** workflow is scheduled at 17 minutes past every hour and can be run by hand from Actions. It advances the branch when the upstream pstack tree changes. Do not edit `cursor`.

`main` holds two kinds of file.

| Kind | Paths | Rule |
| --- | --- | --- |
| Generated | `skills/`, `agents/`, `docs/guide/`, `automations/benny/`, `.devin-plugin/plugin.json`, `UPSTREAM` | Never edit by hand. Regenerate. |
| Written for Devin | `docs/harness/`, `docs/other-devin-workflows.md`, `devin/skills/`, `README.md`, `docs/devin-port.md`, `scripts/`, `.github/` | Edit in a pull request to `main`. |

## Checking mirror sync

GitHub Actions can delay or drop scheduled runs. The schedule avoids the start of the hour, when GitHub reports heavier load. [GitHub Actions schedule documentation](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)

Open the [sync history](https://github.com/ktctakigawa/pstack-devin/actions/workflows/sync-cursor.yml?query=event%3Aschedule) or list recent successful scheduled runs with the GitHub command-line tool.

~~~sh
gh run list --repo ktctakigawa/pstack-devin --workflow sync-cursor.yml \
  --branch main --event schedule --status success --limit 48 --json startedAt,url
~~~

Use the start times to spot gaps, including the time since the latest success. Runs using the updated workflow record the exact fetch time (UTC) and upstream commit in the run summary, even when the tree is unchanged. For earlier runs, use the start time as an estimate. Check the job result to see whether the sync completed successfully.

## The generator

`node scripts/generate-devin-tree.mjs` reads the mirror commit and writes the generated paths.

- It adds an adapter link at the start of every imported skill body. This covers workflow references regardless of how they are written. Skills that configure model roles, inspect transcripts or monitor pull requests also link to the relevant [task instructions](other-devin-workflows.md). The generated help points to Benny’s Local entry.
- It gives agent briefs their own [Devin adapter](harness/devin.md) lookup, removes Cursor's `model` and `is_background` fields from their frontmatter, and replaces Poteto's Cursor-specific skill lookup.
- It points a link to a file that this tree leaves out at that file on GitHub.
- It writes the Devin manifest with upstream's version and `platforms: ["local"]`.
- It adds one line under the title of Benny's `FOR_AGENTS.md` and of each `SKILL.md` in `automations/benny/`. The line sends Devin to the [Benny adapter](harness/devin-benny.md).
- It copies each skill in `devin/skills/` into `skills/`. Edit a Devin-only skill there, never in `skills/`.

`UPSTREAM` records the mirror commit the tree was generated from. Pass `--ref "$(cat UPSTREAM)"` to regenerate an adapter fix at the recorded commit. The generator fails when it detects a known Cursor term without a mapping. It also checks skill names and flags upstream frontmatter that would introduce new Devin runtime overrides. It preserves `disable-model-invocation`.

`node scripts/generate-devin-tree.mjs --check` regenerates from the commit in `UPSTREAM` and fails when the files on disk differ. The **Check generated tree** workflow runs it on every pull request.

## Taking an upstream release

1. Create a branch off `main`.
2. Run `node scripts/generate-devin-tree.mjs`.
3. If it reports a Cursor name without an adapter row, add the row to `docs/harness/devin.md` and run it again.
4. Read the diff of `skills/` for a new assumption about the host that the adapter does not cover.
5. Open a pull request.

## Changing how Devin behaves

Change the adapter, not a skill. A fix that belongs in the skill text for every harness goes to [upstream pstack](https://github.com/cursor/plugins/tree/main/pstack).

The [Claude Code adapter](https://github.com/cursor/plugins/blob/main/pstack/docs/harness/claude-code.md) is maintained upstream. Its generated references point there.

## Known limits

See the [model and tool mappings](harness/devin.md#models), [activation rules](harness/devin.md#skill-activation) and [Benny entry skill](../skills/benny/SKILL.md) for runtime behavior. The [README](../README.md#benny) lists the prerequisites and live-test status.

## Verification

- **Every change.** Run `node scripts/generate-devin-tree.mjs --check` and `git diff --check`. Review the generated diff. Follow each moved link from its installed skill or agent and check that it reaches the intended section.
- **Changed behavior.** Record the Devin Local version and exercise the affected workflow. For model changes, reload a saved profile whose name differs from its `model:` and distinguish the configured model from any runtime evidence. For activation changes, compare `devin skills list --trigger user` and `--trigger model` and check the affected invocation. The [CLI trigger reference](https://docs.devin.ai/cli/extensibility/skills#skill-triggers) and [product skill guide](https://docs.devin.ai/product-guides/skills) describe user-only activation. For a history change, retrieve a session in the target workspace. For a change to a fallback, exercise its unavailable case. Record source checks, live results and unverified cases separately.
- **New platforms.** Before expanding the manifest, run the installation and affected workflows in that environment. For Cloud, check environment health, skill discovery, delegation, workspace history and Cursor-only fallbacks, then document the observed mappings and remaining limits.

### Local verification tools

Use Node.js 22 or later. Run `node --test scripts/*.test.mjs` for the maintainer checks, including mutations of the adapter table.

- `node scripts/review-upstream.mjs [BASE HEAD]` summarizes added and removed files, renames, and the added lines in changed files. It defaults to `UPSTREAM` and `origin/cursor` from the local Git object database. The report checks added known terms against the adapter and exits nonzero on missing mappings or detected Devin execution settings. It checks plain or quoted keys in top-level block mappings, including uniformly indented mappings. Review candidate and unclassified lines and the paths in `frontmatterToReview` manually. This includes frontmatter using flow mappings, merges, or other unsupported forms.
- `node scripts/check-devin-install.mjs [--expected PATH] [--root PATH]` checks both trigger lists, resolved files and matching adapter files. `--root` also checks the resolved install location. Use `--absent` for a control environment or supply both `--user-list PATH` and `--model-list PATH` to verify recorded inventory without launching Devin. The result lists the recognized slash commands. A folder linked with `devin plugins install --local PATH` can use a path-derived namespace, so use the reported command, for example `/devin-local-checks/pstack-devin:poteto-mode`.
- `node scripts/compare-devin-runs.mjs init ROOT` creates fresh `standard`, `current`, and `candidate` cart workspaces. Run any sessions separately with matching model and permissions. Put each explicit Devin trajectory export at `ROOT/<arm>/export.json`. Keep the active account configuration and installation separate from these sessions.
- Review each submitted cart file before running `node scripts/compare-devin-runs.mjs score ROOT --run-reviewed-tests`. This runs local JavaScript with limited filesystem permissions and an empty environment. Use reviewed fixtures because Node's permission mode does not restrict all resources. The score records independent acceptance, the original suite, and whether the submitted tests fail on the old implementation and pass on the submitted and independent correct implementations. It then reports how many of four neighboring faults were detected.

Optional `ROOT/<arm>/run.json` fields are `requested_model`, `requested_profiles`, `skill_command`, `wall_ms`, `exit_code`, `first_source_change_at`, `first_test_change_at`, and `first_failed_test_at`. Times for test order are recorded ISO timestamps from the actual session. A test rerun after the session cannot supply the earlier failure timestamp. Optional `children.json` accepts the parent `session_id` and `children` entries with `agent_id`, `model`, `tools`, `reasoning_effort`, and `fast`. Use recorded execution metadata for these fields. Missing and unlinked evidence stays unverified.

### Local update and rollback rehearsal

Run `node scripts/devin-release.mjs prepare GOOD_SHA CANDIDATE_SHA NEW_DIRECTORY` with full Local distribution commits. Choose the known working commit from a previously verified release. The generated `update/.devin/config.json` and `rollback/.devin/config.json` contain independent GitHub source pins. Use them in separate disposable workspaces with isolated Devin configuration, cache and session storage. Use a distribution commit from `main`, instead of the mirror commit recorded in `UPSTREAM`.

Start a new session in the isolated update workspace. Use the skill inventory to check discovery and its resolved root. Compare the installation using `node scripts/devin-release.mjs verify update CANDIDATE_SHA INSTALLED_ROOT`. If the update or runtime check fails, keep the evidence and start the rollback workspace pinned to the known commit. Repeat discovery and run `verify rollback GOOD_SHA INSTALLED_ROOT`. Record rollback failure separately if it occurs. A file comparison establishes the release contents. Runtime checks establish behavior.

For an unpinned update use `devin plugins update pstack` followed by a new session. Check for managed policy and duplicate-source conflicts. A `--local` installation links a folder and follows that folder's changes. Verify pinned GitHub installs independently. [Devin plugin commands](https://docs.devin.ai/cli/extensibility/plugins/overview)

### Cloud compatibility trial

Run `node scripts/build-devin-cloud-trial.mjs NEW_DIRECTORY` to build an opt-in Cloud-only trial. Validate it with `node scripts/build-devin-cloud-trial.mjs --check DIRECTORY`. The trial contains a user-invoked diagnostic skill and three portable upstream skills. Its read-only brief is guidance for a Cloud worker when available. The Local release retains its Local manifest.

In an isolated authorized Cloud trial, follow the package's `docs/cloud-trial.md` and record environment, discovery, delegation, result retrieval, artifacts, history and fallback individually. Cloud runtime behavior requires separate verification. The bundle excludes Benny, hooks, executable scripts and Local settings.
