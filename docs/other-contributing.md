# Contributing to the Devin port

Target `main` for fixes to the Devin adapter. Do not send changes to `cursor`:
it is a mirror, and the sync job checks its tree against the recorded upstream
commit. For a change that should affect Cursor users too, start with
[upstream pstack](https://github.com/cursor/plugins/tree/main/pstack).

For a bug report, include the Devin surface (Local or Cloud), plugin revision,
skill invoked, expected result, and what happened. Remove credentials, private
prompts, repository contents and account identifiers from examples.

For a pull request, state which upstream behavior the change preserves or
replaces. Give a reproducible check and say which surfaces or model capabilities
were not tested. Keep upstream license notices intact. See the
[maintainer guide](other-devin-port.md) for the branch comparison.
