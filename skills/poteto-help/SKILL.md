---
name: poteto-help
description: Guides users through pstack setup, /pstack-devin:poteto-mode, and picking the skill, playbook, or principle for a task. Type /pstack-devin:poteto-help with a question.
disable-model-invocation: true
---

# Poteto help

Answer the user's question about pstack, hand them a prompt they can send, and link the file the answer came from. For a help question, don't start the work. The user asked how, and a pstack run spends real tokens, so let them send the prompt.

A message that asks for work, such as "use pstack to fix this bug", is not a help question. Read [`poteto-mode`](../poteto-mode/SKILL.md) and do the work under it.

This file maps questions to the skills and guide pages that hold the answers. Those files own the details. Read the file you route to before you quote it, and trust it when it disagrees with this map. The links here point into the installed plugin, which the user may not be able to open, so give the user the Devin distribution's public copy: `https://github.com/ktctakigawa/pstack-devin/blob/main/` followed by its path. Use the installed revision instead of `main` when known and relevant to a version difference.

This distribution contains 59 skill entries and 22 playbooks. That is a source inventory, not a claim that every workflow has run on Devin Local and Cloud. Read the [Devin adapter](../../docs/harness/devin.md) for available native tools and limitations. Plugin skill commands use the `pstack-devin:` prefix; built-in Devin commands and a project's own `verify-*` skills do not.

## Find out what they need

Infer the need from the message and the conversation. A named situation, such as "which skill reviews a PR?", goes straight to its section. If the need is still unclear, ask one multiple-choice question with these options, then answer only the section they pick:

- Get set up
- Start a task with `/pstack-devin:poteto-mode`
- Pick a skill for a situation
- Fix a run that went wrong
- Make pstack my own

Check the state that changes the answer, and mention it only when it does:

- Use the host's available profiles and role settings. Optional preferences in `~/.config/devin/pstack-models.md` are read by pstack skills; their absence is normal and does not mean setup is incomplete. See [Worker selection](../poteto-mode/SKILL.md#worker-selection).
- No `verify-*` skill or other app harness in the project means agents have no scripted way to drive the app. Mention `/pstack-devin:create-verification-skill` when the question is about proving a change works.
- No formal verification skill in the project means no property is checked past what tests reach. Mention `/pstack-devin:create-formal-verification-skill` when the question is about a race, an invariant, or another case tests rarely hit. When one exists and the code it covers changed after the commit it records as last in sync, mention `/pstack-devin:maintain-formal-verification-skill` if the question touches that code.

When the question concerns models or cost, `/pstack-devin:setup-pstack` can show the effective worker choices and change them if requested. Basic use does not require a role-configuration step. Do not infer a worker's actual model from its role name, or call repeated same-model reviews a cross-vendor panel.

## Get set up

1. Install with `devin plugins install ktctakigawa/pstack-devin` in the terminal.
2. Start a new Devin session and a real task with `/pstack-devin:poteto-mode`, a goal, and a check that can pass or fail.
3. Optionally run [`/pstack-devin:setup-pstack`](../setup-pstack/SKILL.md) to inspect or change the profiles already available in the host. It does not provision model-routing infrastructure.

Installing exposes the plugin's rules and skills; it does not start a task or turn on poteto-mode. The [README](../../README.md) and [guide page 1](../../docs/guide/01-setup.md) have the details. Offer to word their first prompt with them, per [`references/prompting.md`](references/prompting.md).

If cost is the worry, explain that extra workers and review panels add work. Keep the panel small, use the host's available model/profile controls, and reserve poteto-mode for tasks that need the full workflow. In Local, `auto` or `inherit-parent` selects `subagent_general`; `subagent_explore` uses the host's default subagent model and does not promise inheritance. Available model and reasoning controls depend on the installed host, so inspect them before recommending a setting.

This is a Devin distribution of upstream pstack. Local uses native subagent profiles; Cloud uses its already-exposed child/session tools and inline instructions because plugin `agents/` profiles do not load there. A missing Cloud tool is a reported limitation, not a request to create an API integration. Cursor-specific routine creation, including `/pstack-devin:make-bot-ui` and the archived Benny setup, is unsupported here.

## Start a task with `/poteto-mode`

`/pstack-devin:poteto-mode` matches the task to a playbook, copies the playbook's steps into the todo list, and runs the other skills as the steps need them. A good prompt states the goal and how to tell it's done. It doesn't list skills, because a hand-written sequence tends to drop or reorder steps the playbook would keep. Read [`references/prompting.md`](references/prompting.md) before you help word one. [Guide page 2](../../docs/guide/02-poteto-mode.md) has examples.

Devin keeps a loaded skill's instructions in the session; it does not use Cursor's Custom Mode keyboard flow. Invoke poteto-mode at the start of a new session, and say "new task" when changing subjects in an existing one. Link [Devin's skills documentation](https://docs.devin.ai/product-guides/skills) when this comes up. The [Worker selection](../poteto-mode/SKILL.md#worker-selection) section chooses the available native profile or child mode. In Local, the bundled implementation profile is `pstack-devin:poteto-agent`; use the declared fallback when it is unavailable, rather than inventing a `subagent_type` argument.

## Pick a skill

The default answer is `/pstack-devin:poteto-mode`, which runs most of the others when its steps need them. Name a skill directly when the user wants more or less of something than the playbook gives. Read the skill before you recommend it, and give one example prompt.

| The user wants to | Skill |
|---|---|
| Do any non-trivial task with rigor | [`/pstack-devin:poteto-mode`](../poteto-mode/SKILL.md) |
| Check that the agent understood their goal and the problem before it starts | [`/pstack-devin:in-your-own-words`](../in-your-own-words/SKILL.md) |
| Get a prompt rewritten deeper, not bigger, before sending it: what a top professional would add, their raw material and methods, and an outside check. It returns the prompt and doesn't do the task | [`/pstack-devin:sharpen`](../sharpen/SKILL.md) |
| Learn the expert words for what they're building, including words borrowed from neighboring fields, with every cited source checked, and get their description rewritten with them | [`/pstack-devin:reframe`](../reframe/SKILL.md) |
| Know how code works now, or where new code should live | [`/pstack-devin:how`](../how/SKILL.md) |
| Know why code is shaped this way, or where a number came from | [`/pstack-devin:why`](../why/SKILL.md) |
| Understand a change or subsystem, explained plainly | [`/pstack-devin:teach`](../teach/SKILL.md) |
| Catch up on their own recent work on a topic | [`/pstack-devin:recall`](../recall/SKILL.md) |
| Catch up on what changed in this chat since their last message, in plain words and small visuals, with every item waiting on them listed and decidable from the reply alone | [`/pstack-devin:ketchup`](../ketchup/SKILL.md) |
| Catch up in a short subtitled video when rendering and inspection tools are available, with a text fallback | [`/pstack-devin:ketchup-video`](../ketchup-video/SKILL.md) |
| Know what a small diff could break outside itself | [`/pstack-devin:blast-radius`](../blast-radius/SKILL.md) |
| Settle types and module shape before code that crosses a function boundary | [`/pstack-devin:architect`](../architect/SKILL.md) |
| Get several attempts at one brief, merged into the best one | [`/pstack-devin:arena`](../arena/SKILL.md) |
| Run parallel checks over slices, or race workers, using available native workers | [`/pstack-devin:swarm`](../swarm/SKILL.md) |
| Have independent available workers review a diff and try to break it, reporting the actual model diversity | [`/pstack-devin:interrogate`](../interrogate/SKILL.md) |
| Fix a bug test-first when a cheap local test exists | [`/pstack-devin:tdd`](../tdd/SKILL.md) |
| Apply TypeScript rules to `.ts` or `.tsx` work | [`/pstack-devin:typescript-best-practices`](../typescript-best-practices/SKILL.md) |
| Strip comments before review, using a reviewer that didn't write them | [`/pstack-devin:no-comments`](../no-comments/SKILL.md) |
| Clean AI tells out of prose | [`/pstack-devin:unslop`](../unslop/SKILL.md) |
| Write docs, an RFC, a README, a PR description, or a commit message to a standard | [`/pstack-devin:technical-writing`](../technical-writing/SKILL.md) |
| Hear the last reply again in plain words | [`/pstack-devin:bro`](../bro/SKILL.md) |
| Give agents a scripted way to drive the app and prove behavior | [`/pstack-devin:create-verification-skill`](../create-verification-skill/SKILL.md) |
| Bring a verification skill and its feature map back in line with the app | [`/pstack-devin:maintain-verification-skill`](../maintain-verification-skill/SKILL.md) |
| Formally verify a race, invariant, or other property that tests rarely reach | [`/pstack-devin:create-formal-verification-skill`](../create-formal-verification-skill/SKILL.md) |
| Bring a formal verification back in line after the code it covers changed, and learn whether a failure is drift or a bug | [`/pstack-devin:maintain-formal-verification-skill`](../maintain-formal-verification-skill/SKILL.md) |
| Show a TLA+ model or a Lean 4 proof as Mermaid charts, with the shortest path to each rule break or unproven gap | [`/pstack-devin:statechart`](../statechart/SKILL.md) |
| Vet a performance number before reporting or acting on it | [`/pstack-devin:benchmark-checklist`](../benchmark-checklist/SKILL.md) |
| Run a large or cross-cutting change, or one to review after stepping away | [`/pstack-devin:figure-it-out`](../figure-it-out/SKILL.md) |
| Keep a decision log during a run, and review it afterward | [`/pstack-devin:show-me-your-work`](../show-me-your-work/SKILL.md) |
| Inspect or change the available native worker profiles for each role | [`/pstack-devin:setup-pstack`](../setup-pstack/SKILL.md) |
| Turn their own working habits into a personal mode skill | [`/pstack-devin:automate-me`](../automate-me/SKILL.md) |
| Turn what a finished task taught into skill edits | [`/pstack-devin:reflect`](../reflect/SKILL.md) |
| Stop agents from repeating the same mistakes in this repo | [`/pstack-devin:correct`](../correct/SKILL.md) |
| Check why the upstream Grok Bot webhook workflow is unavailable in Devin | [`/pstack-devin:make-bot-ui`](../make-bot-ui/SKILL.md) |
| Find their way around pstack | `/pstack-devin:poteto-help` |

If a skill directory next to this one is missing from the table, read its frontmatter and route by its description. The `principle-*` directories are covered under principles below.

Close calls:

- `/pstack-devin:how` explains what the code does. `/pstack-devin:why` explains the reasons. `/pstack-devin:teach` runs one or both and explains the result plainly.
- `/pstack-devin:arena` gives every worker the same brief and merges the best parts. `/pstack-devin:swarm` splits work into slices or a race and returns one report.
- `/pstack-devin:interrogate` reviews the diff. `/pstack-devin:blast-radius` looks for breakage outside the diff and proves the one fact that makes the change safe.
- `/pstack-devin:recall` rebuilds context across recent chats. `/pstack-devin:ketchup` covers only this chat since the user's last message. Resuming one specific chat or branch is the Session pickup playbook.
- `/pstack-devin:figure-it-out` designs one rigorous run. The Autonomous run playbook drives one task to a finish condition.

Not in pstack:

- Cursor's `/deslop`, `control-cli`, and `control-ui` are not dependencies. Review the diff directly and use a project's existing verification harness or available native browser/terminal tools.
- Devin's `/goal` can continue a task when the installed version and plan support it. It is not a recurring scheduler. Only use a native timer/schedule capability if the current CLI actually exposes it; otherwise report that scheduled wakeups are unavailable. Do not recommend Cursor's `/loop` or `/create-skill` as Devin commands.
- pstack has no `/orchestrate` skill. If the slash menu shows `/orchestrate`, another plugin provides it.

## Playbooks and principles

Playbooks are step lists inside `/pstack-devin:poteto-mode`, not skills, so they have no slash command. Inside `/pstack-devin:poteto-mode`, describing the task picks one, and these phrases name one directly:

- "babysit this pr" or "check on pr 123" runs Babysit. It drives the PR to merge-ready and stops there. It doesn't merge unless the user asks to merge, land, or ship.
- "land the stack" runs Shipping.
- "take over this branch" runs Session pickup.
- "pause safely" runs Pause safely.
- "full autopilot on this queue" runs Autopilot-full. "autopilot, don't merge" runs Autopilot-stack.
- "run the eval playbook" runs Eval.

Use the namespaced poteto-mode command when another installed skill could match the same request. The Playbooks section of [`poteto-mode`](../poteto-mode/SKILL.md) lists every playbook. [Guide page 6](../../docs/guide/06-verify-and-ship.md) covers opening, babysitting, and landing a PR.

pstack has no separate planning skill. For work that spans phases or stacked PRs, asking `/pstack-devin:poteto-mode` for a plan runs the [Multi-phase plan playbook](../poteto-mode/playbooks/multi-phase-plan.md), which writes the plan and doesn't implement it. For a design question, the Prototype playbook or `/pstack-devin:architect` settles it in code first.

Principles are one-rule skills that `/pstack-devin:poteto-mode` reads and cites in its replies. The user rarely invokes one. They steer with the names instead, as in "apply prove it works. show me the real output." Typing `/pstack-devin:principle-<name>` still loads one on demand. [Guide page 8](../../docs/guide/08-principles.md) lists them.

## Fix a run that went wrong

| Symptom | Fix |
|---|---|
| The workflow no longer matches the task | Restate the goal and load `/pstack-devin:poteto-mode` in the current session; do not rely on Cursor Custom Mode keys. |
| A question got treated as the next step of the last task | Say "new task", or say the turn doesn't need the mode. |
| A new model choice had no effect | Check the selected native profile and its actual model. Follow the host's reload requirements; a saved preference alone does not prove a new worker ran. |
| Runs cost more than expected | See the cost paragraph under Get set up. |
| A skill didn't load on its own | Invoke its namespaced command or let `/pstack-devin:poteto-mode` select it; check that the plugin is installed in this host. |
| Parallel agents overwrote each other | Give each writer its own worktree and runtime resources, or use an already-available isolated Cloud worker. |
| An overnight run stopped or finished nothing | Check the finish condition, native goal limits, and whether a wakeup capability actually exists. See [guide page 7](../../docs/guide/07-overnight.md). |
| The reply claims success from a green build | Ask for the real command, flow, stored value, or profile. That's the prove-it-works principle. |

For a run that drifts, [`references/prompting.md`](references/prompting.md) has one-line steers. [Guide page 10](../../docs/guide/10-recipes-and-pitfalls.md) has more pitfalls and the recipes worth copying.

## Make pstack my own

- [`/pstack-devin:automate-me`](../automate-me/SKILL.md) drafts a personal mode skill from the user's own history, to use alongside `/pstack-devin:poteto-mode`.
- [`/pstack-devin:reflect`](../reflect/SKILL.md) after a session turns its lessons into skill edits the user approves.
- `/pstack-devin:poteto-mode write a skill for <workflow>` runs the authoring playbook. The eval playbook tests a skill change blind.
- Fix a misbehaving skill in its own PR, not inside the feature work where it went wrong.

[Guide page 9](../../docs/guide/09-make-it-yours.md) covers each of these.

## Reply

Lead with the answer. Give at most one example prompt in a code block, adapted from [`references/recipes.md`](references/recipes.md) when one fits, then the link to that file. Keep it short unless the user asked for the whole map.
