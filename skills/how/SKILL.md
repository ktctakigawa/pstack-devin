---
name: how
description: "Use for \"how does X work\", code walkthroughs before changing something, and placement / ownership / layering questions (\"where should this live\", \"which package owns this\", \"is this the right layer\"). Explains subsystem architecture, runtime flow, onboarding mental models. Use why for motivation."
disable-model-invocation: true
---

# How

Explore the codebase to answer "how does X work?" questions.

If the scope is ambiguous, state your interpretation and explore. The user can redirect.

## 1. Explain

Use Devin's native subagent tool to explore and explain in one pass. Choose the available read-only `subagent_explore` profile when its tools cover the question. If the question needs tools that profile cannot use, choose an available profile with those tools and give it read-only instructions. If no suitable subagent is available, do the same read-only exploration in the current session and say that no separate explorer ran. Do not invent Cursor `Task` arguments or provision a worker service. Give the explorer the user's question and this brief:

> You are writing an architectural explanation for a senior engineer. Explore the codebase and write an explanation that a senior engineer unfamiliar with this area could read and walk away with a solid mental model. They should understand the architecture well enough to start working in it confidently. You have read-only access to the codebase.

## 2. Present

Present the explorer's output. Light edits for clarity or context from the conversation are fine. Do not substantially rewrite a separate explorer's answer.
