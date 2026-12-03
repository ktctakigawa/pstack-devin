# Devin distribution

`cursor` contains exactly the Git tree at `cursor/plugins:<revision>:pstack`
(the `pstack` directory of the recorded upstream commit). Each mirror commit
stores its source in an `Upstream-Commit` trailer. `main` is the default and
installable branch; install this repository, not `cursor/plugins` or a zip.
The Devin manifest uses the separate `pstack-devin` namespace.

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
