### Session pickup

**You own the resume point. Read the prior trail, don't redo it.**

1. Locate the prior trail through the native session view, the current or user-provided transcript, an authorized `--export` ATIF file, an accessible cloud-session URL, or a pushed branch. Use only the identified session and project; do not guess private database paths or scan other projects' history. When the user wants to reopen the original CLI session, use the installed CLI's supported session selector or `--resume` flow. Read the available metadata and last messages first, then scan back for decision points. Parse a long supplied transcript in an available subagent and keep the reduced timeline in the main thread (the **principle-guard-the-context-window** skill). Resolve its profile through the Subagents section. If only a summary is available, state that limit instead of claiming the full transcript was checked.
2. Reconstruct operational state. The branch and worktree, what already landed (`git log`, `git diff` against the base), the open todos, the decisions made. The prior trail is authoritative input. Resist the bias to re-derive it.
3. Diff done vs pending. Compare what shipped against what was planned, name the resume point, do not re-run the prior repro or redo completed work. A "let me verify from scratch" pass means you're treating the trail as untrustworthy when it's authoritative.
4. Route the remaining work to the matching playbook and pick the verdict: continue the execution, ship a finished recommendation, ratify or override a prior conclusion, or postmortem a failed run. The pickup playbook ends here. The routed playbook owns the rest.
5. Verify the inherited claims against the original goal on the real artifact (the **principle-prove-it-works** skill). A passing prior self-report is not the proof. Tool-use claims require actual tool-call records; a summary or an export that omits child calls leaves those claims unverified.

**Reply:** where the prior agent stopped, what you inherited vs redid (ideally nothing redone), the resume point, and the outcome.
