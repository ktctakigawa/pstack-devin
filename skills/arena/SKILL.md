---
name: arena
description: "Spawn N parallel candidates at the same task, pick a base, graft the strongest parts of the losers into it. Use for /arena, 'arena this', 'throw it in the arena', or when one attempt at a non-trivial artifact would lock in the wrong shape."
disable-model-invocation: true
---

# Arena

Read the [Devin adapter](../../docs/harness/devin.md) and [Worker selection](../poteto-mode/SKILL.md#worker-selection), including for a standalone invocation.

Open a todolist with one entry per phase (Frame, Fan out, Cross-judge, Pick, Graft, Verify) before launching anything.

## Phase A: Frame

Every candidate gets the same prompt, so the prompt is the contract.

1. State the artifact each candidate is producing.
2. Derive the rubric, 3-6 concrete gradeable criteria for what success looks like on *this* task. It is the picker's tool in Phase D. Candidates only see the task.
3. Resolve `arena runners` through the shared worker-selection rules. Use the role's configured list or its three-entry Local default (Opus, Codex, Gemini), launching one worker per entry. Check account access to each selected model first. Respect concurrency limits by batching or running serially. For unavailable entries, follow the shared fallback rules; reusing a model is allowed for independent attempts only when the task does not require an exact mix, and must be disclosed. In Local pass profile identifiers to `run_subagent`; do not pass raw model names or Cursor settings. In Cloud use the available native child modes and report if model diversity cannot be established. If two independent candidates cannot run, report the comparison unavailable.
4. Establish a separate Git worktree or an available isolated child environment for each candidate that edits or runs mutating checks. A separate report path is enough only when the underlying work is read-only. For a new standalone artifact, separate output directories are sufficient if no other writable inputs are shared. Verify the paths before launching, per the **separate-before-serializing-shared-state** principle skill. If isolation is unavailable, run candidates serially and disclose it.

## Phase B: Fan out

Start the N workers with Devin's native delegation tools, in the background when supported. Use the profiles or modes selected in Phase A and the current tool schema. Give each the same task, the exact source revision, shared grounding, its verified output location, and instructions to produce the artifact and a short rationale naming the alternatives it considered and what it rejected. For Cloud children, supply the grounding and required worker instructions in their own environment or inline; local file paths alone are not a handoff.

For Local workers, include the exact path to the installed
`skills/poteto-mode/worker.md` and the relevant task instructions, even when
arena or interrogate is invoked on its own. Keep evaluator-only instructions
and model labels out of blinded candidate briefs.

If a candidate produces no output, proceed with N-1 and note the dropout. With only one result, report that no candidate comparison ran.

## Phase C: Cross-judge

After all Phase B candidates complete, resolve `arena cross-judge pool` through the shared Devin worker-selection rules. Use the configured pool or the bundled Local default, in order, and launch only the first available judge whose known vendor differs from the parent's known vendor. Neither a different profile name nor `auto`/`inherit-parent` proves vendor diversity. Fable and Opus have the same vendor. If either vendor is unknown, or no eligible profile or child mode is available, skip this phase and record why. Do not require setup just to use an eligible bundled profile.

Give the judge read-only scope, the worker instructions as in Phase B, and enough tool access to inspect the artifacts. While you read in Phase D, it scores each candidate by path label against each rubric criterion and recommends a base. Use the native worker result, not a claim that a judge was started.

## Phase D: Pick a base

Read every candidate end to end before picking. Score each against the rubric criterion by criterion, not on holistic feel, and compare with the cross-judge when Phase C ran one. Agreement on the base confirms the pick. Disagreement means one of you is biased or the rubric was ambiguous. Read both rationales before deciding.

Pick the base a future maintainer can extend most easily without breaking invariants. When two feel tied, prefer the cleaner boundary or smaller API, per the Laziness Protocol.

## Phase E: Graft

Walk each losing candidate once more for what is worth porting into the base, usually one or two things per candidate, not most of it. Fold each graft in by hand, per the **redesign-from-first-principles** principle skill, so the result stays coherent under one mental model. Don't paste mechanically.

If the candidates converge on one shape, that is strong agreement. Note it and ship the consensus shape. No graft is needed. If they wildly diverge, Phase A was under-specified. Reframe and re-run rather than averaging the divergence.

## Phase F: Verify

Verify the synthesized artifact like any other output, per the **prove-it-works** principle skill. If verification finds a problem the arena missed, either Phase A was wrong (re-frame and re-run) or a candidate caught it and you missed the graft (go back to Phase E). Don't paper over it.

## Outputs

One synthesized artifact, with a short synthesis note alongside naming the base and why, the cross-judge's verdict or that Phase C skipped the judge, each graft with its source candidate, what was rejected and why, any convergence or dropouts, and the verification result.
