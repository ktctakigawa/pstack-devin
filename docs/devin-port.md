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

`node scripts/generate-devin-tree.mjs` reads the mirror commit and writes the generated paths. It makes six changes to upstream's files:

- It adds one line under the title of each skill that uses a Cursor name. The line sends Devin to the [Devin adapter](harness/devin.md).
- It removes the `model:` line from each file in `agents/`, so the plugin pins no model.
- It points a link to a file that this tree leaves out at that file on GitHub.
- It writes the Devin manifest with upstream's version and `platforms: ["local"]`.
- It adds one line under the title of Benny's `FOR_AGENTS.md` and of each `SKILL.md` in `automations/benny/`. The line sends Devin to the [Benny adapter](harness/devin-benny.md).
- It copies each skill in `devin/skills/` into `skills/`. Edit a Devin-only skill there, never in `skills/`.

`UPSTREAM` records the mirror commit the tree was generated from. The generator fails when a skill uses a Cursor name that the adapter has no row for, so a new upstream term needs an adapter row before the tree can be regenerated.

`node scripts/generate-devin-tree.mjs --check` regenerates from the commit in `UPSTREAM` and fails when the files on disk differ. The **Check generated tree** workflow runs it on every pull request.

## Taking an upstream release

1. Create a branch off `main`.
2. Run `node scripts/generate-devin-tree.mjs`.
3. If it reports a Cursor name without an adapter row, add the row to `docs/harness/devin.md` and run it again.
4. Read the diff of `skills/` for a new assumption about the host that the adapter does not cover.
5. Open a pull request.

## Changing how Devin behaves

Change the adapter, not a skill. A fix that belongs in the skill text for every harness goes to [upstream pstack](https://github.com/cursor/plugins/tree/main/pstack).

## Known limits

Devin registers each file in `agents/` as a profile, so `pstack:poteto-agent` and `pstack:comment-sicko` appear in the profile list. The adapter sends both roles to `subagent_general`, which runs on the parent's model. A session that picks the `pstack:` profile runs on Devin's default subagent model and reads that file without the adapter.

Devin honors `disable-model-invocation`, so a skill with that key stays out of the model's catalog and runs only as `/pstack:<name>`. Devin has no skill equivalent of `paths`, so `typescript-best-practices` loads only on command.

## Verification

Keep source checks and live checks apart. The generator's check proves that the tree matches upstream plus the six changes. It does not prove that Devin follows the adapter. For a release, install the plugin in Devin Local and run one skill that delegates, one that reads history, and one that meets a Cursor-only step. Record which of these ran. A missing model, tool or trace is a gap, not a pass.

Devin Cloud is untested. Before adding `cloud` to the manifest's `platforms`, run those same checks in a Cloud session and add the Cloud mappings to the adapter.
