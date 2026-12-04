# Devin distribution

`cursor` contains exactly the Git tree at `cursor/plugins:<revision>:pstack`
(the `pstack` directory of the recorded upstream commit). Each mirror commit
stores its source in an `Upstream-Commit` trailer. `main` is the default and
installable branch; install this repository, not `cursor/plugins` or a zip.
The Devin manifest uses the `pstack` namespace, so skills are invoked as
`/pstack:<skill>`. The repository source remains `ktctakigawa/pstack-devin`.

Enable GitHub Actions and allow this workflow to push fast-forward updates to
`cursor`. The sync is scheduled for the start of every hour. To test without waiting,
select **Mirror official Cursor pstack** in Actions, choose **Run workflow**
on `main`, and inspect the `sync` job. A manual run performs a real sync:
if the upstream tree is unchanged, `cursor` stays at the same commit.
Private repository runs count toward the account's Actions allowance.
Do not edit `cursor`. To update the distributed port, review
and merge a pull request from `cursor` into `main`, keeping this adapter and resolving conflicts
explicitly. The sync job does not install or publish upstream changes to users.

For a release, verify the source trailer against the official subtree, inspect
`git diff cursor..main`, check that no skill or helper changed unintentionally,
and test a namespaced skill and delegation on the target Devin surface.
Cursor transcripts, model routing, automation and worker isolation are not
portable merely because the skill documents match.

## Portability policy

Keep Local and Cloud support where the ordinary Devin session exposes the
needed native tools. Do not add a service, scheduler, Terraform deployment or
API registration flow to obtain parity with an upstream feature. Document an
unsupported capability at its entry point and in the
[Devin execution guide](harness/devin.md). The mirror workflow above is
repository maintenance, not a task scheduler installed for plugin users.

Review every top-level skill for required host tools, model identifiers,
history locations, persistent writes and automation assumptions. Preserve
portable task instructions and helper scripts. Change runtime-dependent
instructions where a standalone invocation would otherwise use Cursor's tools
or paths; a shared adapter must also be reachable from that entry point.

Record source checks separately from live validation. On a host with Devin,
verify plugin loading, a standalone skill, a delegated task, an available
model/profile mapping, authorized transcript access and child-stop behavior.
For scheduling, verify an actual native trigger if offered, or the explicit
unsupported result. A missing Devin executable, model, driver or trace is a
validation gap, not a passing test. There is no requirement to set up external
automations to run these checks.
