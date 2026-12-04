---
name: swarm
description: "Fan out N parallel workers, drain them, and return one report. Use for /swarm, 'swarm this', or parallel coverage, races, gauntlets, and exploration."
disable-model-invocation: true
---

# Swarm

Read the [Devin adapter](../../docs/harness/devin.md) and [Worker selection](../poteto-mode/SKILL.md#worker-selection), including for a standalone invocation.

## Start

Open a todolist with one entry per phase before launching anything.

1. Frame
2. Fan out
3. Aggregate
4. Report

## Phase A: Frame

1. State the done predicate and the artifact or report the swarm must return.
2. Choose the shape. Partition into slices, race N workers on identical briefs, or mix both. For a race or mixed shape, declare `first pass`, `rank all`, or `best-of` before spawning.
3. Resolve `swarm workers` through the shared Devin worker-selection rules. Local values identify profiles; `auto` and `inherit-parent` select `subagent_general`. With no preference use the existing native default for this role. For a model race, record each arm's known model; if diversity cannot be established, report that limitation rather than claiming a multi-model race.
4. Establish a separate Git worktree or an available isolated child environment for each worker that writes or runs mutating checks. Separate report files alone are sufficient only for read-only tasks. If isolation is unavailable, serialize the writes and say so. When workers verify or measure commits, each brief names the exact SHAs. A measurement brief also names the method (sample count, what one sample is, order). The worker records both in its result.

## Phase B: Fan out

Start the N workers through Devin's existing native delegation tools and current schema, respecting concurrency limits. In Local, use `run_subagent` with the resolved profiles and background execution when supported; use `read_subagent` to collect results. Cloud is optional when the CLI's existing native delegation or the current session's child-session tools can create independent workers. Do not require a Cloud worker for work the current environment can perform.

Give a Cloud worker the required pushed branch or commit and verify that it checked out that revision. Do not pass Cursor's `cloud_base_branch` or `environment` fields to a Devin tool. Supply required instructions and inputs in the child's environment; do not assume it can read local paths.

Every brief stands alone. Include the goal, scope, exact slice or race arm, how to verify, and what to report. Reports use `PASS`, `ISSUES`, or `BLOCKED` with evidence. A worker that can prove a defect reports `ISSUES` and lists every issue it can prove, not only the first.

If a worker drops out, proceed with N-1 and note it.

## Phase C: Aggregate

Read each worker's terminal result from Devin's native tool. Drop a result that does not record the SHAs and method its brief names, and respawn that worker once. After a second miss, record a gap. A gap does not count as a pass. For coverage, every required slice needs a result. For a race, apply the selection rule declared up front. Use first pass, rank all, or best-of. Do not paste raw worker dumps.

## Phase D: Report

Return one consolidated in-chat report with a result table, issue one-liners, gaps or dropouts, the actual profiles and known models, any serial fallback, and the race rule when used. Verify that workers have finished or been cancelled before cleanup; stopping the parent does not establish that children stopped.
