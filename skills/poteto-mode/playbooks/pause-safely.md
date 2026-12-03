### Pause safely

**You own a clean stop. Leave a checkpoint a cold-start agent can resume from.** This is explicit only. On "keep going", "going to bed, keep going", or "don't stop", do not pause.

1. Stop at a safe boundary. Finish the current atomic step or back out of it. Start nothing new. Enumerate known owners and nested subagents, send each a hold or cancel through the available native controls, and confirm each writer has ended or reached an observed no-writes state. Interrupting the parent does not cancel its children. If the host only provides an individual cancel control or a child's state cannot be read, name that worker and the required action; its stop remains unconfirmed.
2. Take no irreversible action to pause. No PR and no push unless you already had one out.
3. Make the work durable once writers for that worktree have stopped. Commit only the task's uncommitted edits as one clear `wip:` commit on the current branch so nothing is lost. Do not stage a shared tree that an unconfirmed child can still mutate. If the tree is broken, say so in the commit body in one line.
4. Write the resume note off-context. Capture intent, what you were doing, progress and what's verified, current state, next steps, key files, and gotchas. For the compaction trigger write it to a file like `/tmp/<slug>-resume.md`. If a show-me-your-work trail exists, point at it instead of duplicating it.

**Reply:** where the work stopped, what's on disk versus still in your head (paths, no diff dumps), the commits you made and whether the tree is clean, each child's confirmed or unconfirmed stop state, and the first action on resume. This is a pause, not a final report; do not claim a clean stop while a writer remains unconfirmed.
