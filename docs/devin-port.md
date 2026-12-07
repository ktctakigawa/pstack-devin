# Devin distribution

`main` is the installable Devin distribution. Its skills are invoked as `/pstack:<skill>`, and the install source is `ktctakigawa/pstack-devin`.

## Branches

`cursor` contains exactly the Git tree at `cursor/plugins:<revision>:pstack`. Each mirror commit records its source in an `Upstream-Commit` trailer. The **Mirror official Cursor pstack** workflow advances it every hour and can be run by hand from Actions. Do not edit `cursor`.

`main` holds two kinds of file.

| Kind | Paths | Rule |
| --- | --- | --- |
| Generated | `skills/`, `agents/`, `docs/guide/`, `automations/benny/`, `.devin-plugin/plugin.json`, `UPSTREAM` | Never edit by hand. Regenerate. |
| Written for Devin | `docs/harness/devin.md`, `docs/harness/devin-benny.md`, `devin/skills/`, `README.md`, `docs/devin-port.md`, `scripts/`, `.github/` | Edit in a pull request to `main`. |

## The generator

`node scripts/generate-devin-tree.mjs` reads the mirror commit and writes the generated paths.

- It adds an adapter link at the start of every imported skill body. This covers workflow references regardless of how they are written. The generated help also points to Benny's Local entry.
- It gives agent briefs their own [Devin adapter](harness/devin.md) lookup, removes Cursor's model, background and read-only fields from their frontmatter, and replaces Poteto's Cursor-specific skill lookup.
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

Devin registers `pstack:poteto-agent` and `pstack:comment-sicko` as custom profiles. A direct choice uses Devin's default subagent model and the profile's adapter lookup. When a pstack workflow delegates, it uses a configured role profile or falls back to `subagent_general` for the role. See the [model and tool selection rules](harness/devin.md#models).

See [skill activation](harness/devin.md#skill-activation) for `disable-model-invocation`, `triggers` and Cursor's `paths` field. Benny keeps model discovery enabled for explicit natural-language requests and checks that request before starting.

## Verification

Record source checks and live checks separately. Run the generator's `--check` and `git diff --check`. In Devin Local, record the version, check `devin doctor` and both skill trigger lists, and try a small delegation, a workspace history read and a Cursor-only fallback. Check model reload with a saved profile whose name differs from its `model:`. Record the configured model separately from the runtime model and name any check you could not run.

Devin Cloud is untested. Before adding `cloud` to the manifest's `platforms`, run those same checks in a Cloud session and add the Cloud mappings to the adapter.
