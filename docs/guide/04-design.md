# Design before you write code

One attempt at a hard design can lock in the first shape the model thought of. `/pstack-devin:architect` settles types and boundaries before implementation. `/pstack-devin:arena` runs independent attempts at the same brief and merges the best parts. `/pstack-devin:interrogate` has available native reviewers try to break the result. Different models are used only when suitable profiles are actually exposed, and the report says when model diversity is missing or unknown. For coverage, `/pstack-devin:swarm` fans out slices or races and aggregates their results.

The two most common design mistakes are taking the agent's first design and polishing a plan that no code has tested. This page fixes both. You plan through code. Prototypes answer the open questions, a README or tutorial sets the target, and the written plan comes last.

![Three robots draft competing bridge models at their own tables under /architect, /arena, and /interrogate panels, while a judge robot with a clipboard inspects skeptically.](./images/design.jpg)

## Settle the shape with `/architect`

```text
/pstack-devin:architect design the import pipeline before writing any code. i care most about how callers use it.
```

[`/pstack-devin:architect`](../../skills/architect/SKILL.md) traces every system the change touches first. Then it sketches two different shapes, each with types, signatures, and module boundaries, and picks the one where each piece of state has one owner, each task has one way to do it, and callers need to know least. For a large or contested design, it runs `/pstack-devin:arena` instead of sketching alone. If you want to see the design before any code, say so in the prompt.

The design isn't sacred once code starts. If the same workaround keeps coming back, `/pstack-devin:architect` redesigns instead of patching around it.

## Fan out attempts with `/arena`

```text
/pstack-devin:arena take my prompt to the arena verbatim. i want to compare their proposals with yours.
```

[`/pstack-devin:arena`](../../skills/arena/SKILL.md) is the general tool underneath. Available native workers attempt the same brief within the host's limits. Writers and mutating checks use separate worktrees or isolated child environments; separate output files alone suffice only for read-only work or new standalone artifacts. If isolation cannot be provided, the candidates run serially. A read-only judge from a known different vendor scores the candidates when a suitable profile is available. Otherwise the coordinator reports the missing cross-vendor judgment and picks the base itself. It reads each candidate end to end, grafts in the useful parts, and verifies the result.

```mermaid
flowchart LR
    A[One task] --> B[Configured panel]
    B --> C[Candidate 1]
    B --> D[Candidate 2]
    B --> E[Candidate N]
    C --> F[Cross-judge]
    D --> F
    E --> F
    F --> G[Pick a base]
    G --> H[Graft the best parts]
    H --> I[Verify]
```

The panel comes from your [`/pstack-devin:setup-pstack`](../../skills/setup-pstack/SKILL.md) configuration, and you can adjust it per task. Ask for more candidates when the decision matters, fewer when it doesn't:

```text
/pstack-devin:arena this, 5 candidates. the cache key format is expensive to change later.
```

## Cover slices and races with `/swarm`

```text
/pstack-devin:swarm check every package under packages/ against its check.sh. one worker per package. one report.
```

[`/pstack-devin:swarm`](../../skills/swarm/SKILL.md) fans N workers across independent slices, coverage matrices, gauntlet lanes, exploration partitions, or declared race arms. Each worker gets its own scope and check, then reports `PASS`, `ISSUES`, or `BLOCKED`. The parent waits for the workers and returns one compact report with any gaps or dropouts.

Reach for it when parallelism buys coverage or lets independent checks race. `/pstack-devin:arena` gives every worker the same design or code brief, then picks a base and grafts the best parts. `/pstack-devin:swarm` covers slices or runs a race with a selection rule declared up front. It does not use the base-selection and grafting ceremony.

## Break it with `/interrogate`

```text
/pstack-devin:interrogate the whole branch, but skeptically. no nitpicks unless it's an actual bug or regression.
```

[`/pstack-devin:interrogate`](../../skills/interrogate/SKILL.md) gives the change and its intent to native reviewers selected from available profiles. Each needs tools that can run a check against the real code. A finding survives only when rerunning its command shows a failure that breaks the intent. The report gives the actual profiles and known models, verified findings, and dropped findings with their reasons. It applies no fixes.

Read the Dropped list too. You can override the verdict.

## Prototype instead of debating

Never take the first design. Ask for a few, and pick from evidence you can see:

```text
/pstack-devin:poteto-mode prototype a few options for the new dropdown menu. take screenshots or videos for me to compare.
```

The [Prototype playbook](../../skills/poteto-mode/playbooks/prototype.md) builds throwaway sketches in a scratch directory, puts the variants behind one switcher, drives each one, and captures screenshots or timings. It also works for behavior and algorithms, not just UI. Prototypes are planning with code. They let the agent answer its own open questions by running something instead of asking you, and they leave room for an option you wouldn't have thought of.

The same idea scales up to a real design. Pair `/pstack-devin:architect` with prototypes and keep a review gate:

```text
/pstack-devin:poteto-mode we need rate limiting for external webhooks. /pstack-devin:architect it first, and answer open questions with prototypes. let me review before proceeding.
```

Don't spend adversaries on an abstract plan. `/pstack-devin:interrogate` drops every finding a run does not prove, so a plan with no code behind it gives them little to break. Let prototypes settle the questions, then review what got built.

## Write the README first for shared code

For a package or API that other code will use, start with the doc a user would read:

```text
/pstack-devin:poteto-mode write a tutorial for how i would use the new config package first. then /pstack-devin:teach me why it beats the current one.
```

Writing the tutorial first forces the caller's view. You describe the API to a hypothetical user and work back to the implementation. The doc also becomes a concrete target the agent checks its own work against. Name [`/pstack-devin:technical-writing`](../../skills/technical-writing/SKILL.md) when the doc itself matters, so a tutorial stays a tutorial instead of drifting into reference and explanation at once.

## Plan after the design settles

pstack has no planning skill, on purpose. When you do want a written plan, ask for it once the design is settled:

```text
/pstack-devin:poteto-mode turn this design into a plan. small verifiable PRs, each with its own verification steps.
```

The [Multi-phase plan playbook](../../skills/poteto-mode/playbooks/multi-phase-plan.md) settles any remaining open questions by prototype, then writes one section per PR, each ending in proof that the change works. A passing test suite alone doesn't count as that proof. The plan is the deliverable. The playbook doesn't implement it, and execution starts only when you say go.

For a migration, state the bar in the prompt:

```text
/pstack-devin:poteto-mode plan the migration of our ui library to the new styling system. small verifiable PRs, each with visual regression checks. the result must match the original exactly, bugs included.
```

"bugs included" keeps the migration from quietly fixing things on the way, which would make the old and new output impossible to compare. For a project that spans many days, you can commit the plan to the repo for a while so other agents see the work in progress. Delete it when the work lands.

## How much design work does a task deserve?

You might be wondering whether every change needs this. No. Most changes need none of it. A rough ladder:

- A small, finished change you're unsure about needs `/pstack-devin:interrogate` alone.
- A change that crosses function boundaries or moves ownership earns `/pstack-devin:architect`, which brings `/pstack-devin:arena` with it when the design is large or contested.
- A standalone decision where independent attempts would help, like naming, formats, or an algorithm, is `/pstack-devin:arena` directly.
- A coverage matrix, set of parallel checks, or race with declared arms is `/pstack-devin:swarm`.
- An open question you could answer by running something, like a layout, a timing, or an approach, gets a prototype, not a debate.
- A contested design that's expensive to reverse gets `/pstack-devin:architect`, then `/pstack-devin:interrogate` before shipping.
- Work that spans several PRs gets a plan, written after the design settles.

`/pstack-devin:poteto-mode` already applies this ladder. Boundary-crossing work triggers `/pstack-devin:architect` on its own, so you reach for these directly mainly when you want more or less scrutiny than the default.

Next: [Build and clean the change](./05-build-and-clean.md).
