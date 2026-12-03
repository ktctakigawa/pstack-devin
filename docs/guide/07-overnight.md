# Run work while you sleep

Long tasks need a checkable finish condition, an isolated worktree or an available Cloud worker, and a decision log you can audit afterward. Use Devin's existing continuation controls. A plugin cannot promise that a local process will keep running after the machine stops, or that a future wakeup exists when the CLI does not expose one.

![She waves goodnight from the door while robots keep the factory running, one updating a DECISION LOG wall board under a BUILD LOOP ACTIVE sign.](./images/overnight.jpg)

## Earn the trust before the loop

A loop you don't trust just produces unchecked work faster, and the mess compounds with every iteration. Before you leave one running, check that it has earned it:

- You've done the task once by hand, or watched an agent do it, so you know what good looks like.
- The agent has the tools and signals you'd use yourself: the verification skill, the profiler, the logs.
- Every stage proves its work and can stop the line when the work misses the bar.
- You've read a few transcripts and turned the repeated failures into tools, skills, or checks.

Make the loop autonomous only after all four hold. Until then, run it while you watch.

## The overnight contract

A good handoff has the goal, the finish condition, permissions, and an escape hatch. It doesn't need to be long:

```text
/pstack-devin:poteto-mode im going to bed. migrate every caller to the new parser in a fresh worktree off <base>.
done means zero old callers, all parser fixtures pass, old api deleted.
keep a decision log. don't ask me before committing.
continue while the native session allows it. if blocked or paused by the host, checkpoint and explain what remains.
```

Walk through what each line buys you:

- "im going to bed" asks the agent to make routine reversible decisions within the permissions already given.
- "done means..." turns the goal into checks every iteration can run.
- "fresh worktree off `<base>`" keeps the run from colliding with anything else you have open.
- "don't ask me before committing" pre-answers the permission the agent would otherwise block on.
- The [Autonomous run playbook](../../skills/poteto-mode/playbooks/autonomous-run.md) uses available native continuation and rechecks the finish condition after each unit of work.
- The escape hatch lets it stop at a genuine dead end and write up why, which beats eight hours of creative goal reinterpretation.

Because you'll review this work after stepping away, `/pstack-devin:poteto-mode` routes it through [`/pstack-devin:figure-it-out`](../../skills/figure-it-out/SKILL.md), which designs the run's phases before any code and wires in the decision log.

To stop a run on purpose, tell the agent to pause, or that you are about to go offline or restart Devin. The [Pause safely playbook](../../skills/poteto-mode/playbooks/pause-safely.md) checkpoints the current step and any active workers, and writes a resume note. A fresh session picks the work up from that note through the Session pickup playbook. A parent interruption does not by itself prove that every child has stopped.

## Native continuation and scheduling

Check the installed CLI's help before choosing a control. Current Devin release notes describe `/goal <objective>` for continuing a task across turns until it is done or blocked. It pauses after 50 turns and is unavailable on prompt-based plans. These are host limits, not a reason to spawn replacement sessions or change plans automatically. See the [Devin stable release notes](https://docs.devin.ai/cli/changelog/stable).

After loading poteto-mode, a supported CLI can start the goal with:

```text
/goal finish the parser migration using the loaded pstack workflow. done means zero old callers, passing parser fixtures, and the old api deleted.
```

This continues the current task; it does not mean "wake tomorrow" or "repeat every hour." Use a native timer or schedule only when the installed CLI actually exposes it, following its documented syntax and cancellation controls. If it does not, say that scheduled wakeups are unavailable and leave a checkpoint or a command the user can run later. Do not substitute cron, launchd, a sleeping shell, a custom scheduler or daemon, Terraform, API registration, or GUI-based Cloud Automations setup. Cursor's `/loop` is not a supported Devin scheduling instruction.

## What the loop does all night

```mermaid
flowchart TD
    A[Check the finish condition] --> B[Make the smallest justified change]
    B --> C[Verify against the real artifact]
    C --> D{Progress?}
    D -->|Yes| E[Commit]
    D -->|No| F[Discard]
    E --> G[Log one decision row]
    F --> G
    G --> A
```

One change, one check, one log row, every iteration. Changes that didn't help get discarded, not left to ride. A plateau means pivot, not stop, and the finish condition never quietly relaxes to declare victory.

## The morning audit

[`/pstack-devin:show-me-your-work`](../../skills/show-me-your-work/SKILL.md) is what makes the run reviewable. Each row records the time, phase, decision, reason, an evidence pointer, and the result, in a TSV at `decisions.tsv` (or `.audit/<task-slug>.tsv` when several runs share a directory). It stays local by default. Commit it when the work is ambitious enough that a reviewer needs the trail to trust the result.

When you're back, ask for the run in review form:

```text
/pstack-devin:show-me-your-work catch me up on what you did last night
```

Before handing back, the skill uses a separate native reviewer when one is available, preferring an exposed profile on a different vendor's model. It reports the actual model when known and does not call same-model reviewers a cross-vendor panel. The reviewer checks the trail against available session evidence or an explicitly identified export; missing child traces remain unchecked. The reply's Attention section names any missing independent review, model diversity, or transcript coverage. Read that section first, then the log rows it points at.

For a quick status instead of an audit, run [`/pstack-devin:ketchup`](../../skills/ketchup/SKILL.md) in the chat that ran the work. It reads only, and tells you in plain words what changed since your last message, with the screenshots and small diagrams the work produced. Then it lists each call waiting on you, such as a merge, an approval, or a choice between options, with its pick, the evidence, and the risk, so you can decide from the reply alone.

## When the night holds a queue, not a task

The contract above drives one task to one finish condition. Some nights hold more, a queue of independent changes or a whole program. Two playbooks and one skill scale the same trust up.

[Autopilot-full](../../skills/poteto-mode/playbooks/autopilot-full.md) runs a queue of independent PRs to merged. Each PR gets one owner agent that carries it from build through merge, and no owner merges on its own verdict. A swarm of fresh verifiers checks the owner's code-ready head. A later rebase or minor fix gets one fresh verifier, and only new behavior or a large new diff calls the full swarm again. Only a clean verdict on the patch that merges authorizes the merge:

```text
/pstack-devin:poteto-mode full autopilot on this queue. each item is independent. i want them merged by morning.
```

[Autopilot-stack](../../skills/poteto-mode/playbooks/autopilot-stack.md) is Autopilot-full without the merge. You wake up to verified PRs, each with its verdict, and you review and land them yourself. A PR stacks only on a PR it builds on. Pick it over Autopilot-full when you want your own eyes on the work before anything merges:

```text
/pstack-devin:poteto-mode autopilot these five changes, but don't merge. i'll land them in the morning.
```

A whole program, such as a migration across many packages, has no playbook of its own. `/pstack-devin:poteto-mode` routes large or cross-cutting work to [`/pstack-devin:figure-it-out`](../../skills/figure-it-out/SKILL.md), which designs one rigorous run for it:

```text
/pstack-devin:poteto-mode migrate every package to the new store. own it until each one is converted and merged. i'll check in twice a day.
```

## Run many projects in parallel

Give each body of work its own Devin session and isolated worktree, or use an already-available native Cloud handoff. Local work depends on the local process and machine remaining active. A Cloud handoff is useful only when the current host exposes it and the necessary repository access is already available; this guide does not provision that service. Workers receive the relevant instructions from [`worker.md`](../../skills/poteto-mode/worker.md) and the selected playbook. Cloud workers need those instructions supplied directly because plugin `agents/` profiles are Local-only.

A few habits help:

- Give each feature, migration, or performance task its own session and branch. Stay within the host's worker and resource limits.
- Pass relevant context explicitly through the native handoff, a run note, or user-provided history. Do not assume workers can read every earlier chat.
- Give each PR a verification swarm before it merges, and let Autopilot-stack or Autopilot-full carry the queue.
- Ask the coordinator for a plan backed by data, and have it answer open questions with prototypes before it asks you.

One prompt can define the program, from research through execution:

```text
/pstack-devin:poteto-mode refactor this repo so its architecture is more agent friendly. use /pstack-devin:correct and /pstack-devin:architect on past commits and review comments to find the mistakes agents make most here. use /pstack-devin:recall for context from past chats. answer open questions with prototypes instead of asking me. come back with a plan backed by real data. once i approve it, run it with autopilot-stack or autopilot-full, and ask me which.
```

## Repeated and event-driven work

When the CLI has an existing native schedule or event tool, it can start a requested check without another manual invocation. Confirm that capability before promising it. The useful stages stay the same: triage a report, reproduce it, fix it, verify the fix. Two rules keep such a run reviewable:

- Every stage can stop the line. Triage can decide the report is expected behavior, repro can fail to reproduce it, and the fixer can judge the change too risky. Each of those outcomes is useful, because it keeps bad work from reaching the next stage, where it costs more to undo.
- Every stage hands over evidence. Repro attaches screenshots and video of the broken state, and the fix attaches before-and-after proof. A human can then check that the agent fixed the right thing before reading a line of code.

The repository retains the upstream [Benny automation material](../../automations/benny/README.md) for reference. Its Cursor setup is not a Devin CLI capability and is not part of this distribution's runnable workflow. Do not follow it as a fallback for a missing native schedule or ask the user to configure a Cloud Automation.

**Pitfall:** a duration is not a finish condition. "work on this for 4 hours" gives the agent nothing to check. Give the native task continuation a predicate that can pass or fail, and report any host pause or unavailable wakeup instead of claiming unattended completion.

Next: [Steer with principle names](./08-principles.md).
