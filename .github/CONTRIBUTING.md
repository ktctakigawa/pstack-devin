# Contributing to the Devin port

Target `main` for fixes to the Devin adapter. Do not send changes to `cursor`:
it is a mirror, and the sync job checks its tree against the recorded upstream
commit. Do not edit `skills/`, `agents/` or `docs/guide/` either: they are
generated, and a check fails when they differ from the generator's output.
Change Devin's behavior in the [Devin adapter](../docs/harness/devin.md). For a change
to a skill's text, start with
[upstream pstack](https://github.com/cursor/plugins/tree/main/pstack).

For a bug report, include the Devin surface (CLI or Desktop), plugin revision,
skill invoked, expected result, and what happened. Remove credentials, private
prompts, repository contents and account identifiers from examples.

For a pull request, state which upstream behavior the change preserves or
replaces. Give a reproducible check and say which surfaces or model capabilities
were not tested. Keep upstream license notices intact. See the
[maintainer guide](../docs/devin-port.md) for the branch comparison.
