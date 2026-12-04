# Running pstack on Devin

Read the [execution rules](../../rules/pstack-devin.md) for Cursor-to-Devin
tool mappings, approval boundaries and required skips. They apply to the
playbooks and worker instructions too. Invoke this distribution's skills as
`/pstack-devin:<name>`.

Local delegates read the exact skill and worker files named by their parent.
Cloud children use their own installed copy at the same revision or instructions
supplied in the brief. If a required worker, mode, transcript or safety
guarantee is unavailable, report the limitation rather than a successful step.
