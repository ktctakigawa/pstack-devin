# Devin distribution

`main` contains exactly the Git tree at `cursor/plugins:<revision>:pstack`
(the `pstack` directory of the recorded upstream commit). Each mirror commit
stores its source in an `Upstream-Commit` trailer. `master` is the default and
installable branch; install this repository, not `cursor/plugins` or a zip.
The Devin manifest uses the separate `pstack-devin` namespace.

After the adapter has been merged into `master`, enable GitHub Actions and
allow this workflow to push fast-forward updates to `main`. The schedule
checks every six hours; run it manually from `master` to refresh sooner.
Do not edit `main`. To update the distributed port, review and merge a pull
request from `main` into `master`, keeping this adapter and resolving conflicts
explicitly. The sync job does not install or publish upstream changes to users.

For a release, verify the source trailer against the official subtree, inspect
`git diff main...master`, check that no skill or helper changed unintentionally,
and test a namespaced skill and delegation on the target Devin surface.
Cursor transcripts, model routing, automation and worker isolation are not
portable merely because the skill documents match.
