### Authoring or modifying a skill

**You own the skill's voice.**

1. Use an installed Devin skill-authoring workflow if one is available; otherwise edit `SKILL.md` with the normal file tools. For a project skill, use `.agents/skills/<skill>/SKILL.md` or the project's established `.devin/skills/<skill>/SKILL.md`. For a personal skill, use a user-owned directory explicitly supported by the active host. When updating this source repository, edit the source skill in place. Do not modify an installed plugin cache or require another editor's authoring skill.
2. Validate the skill: frontmatter has `name` and `description`, referenced files exist, cross-skill links resolve.
3. Test cases if structural. Skip if subjective.
4. For repository changes, run **Opening a PR** within the user's authorized scope. A personal skill outside a repository is saved in its supported location without creating an unrelated repository or PR.

When in doubt, delete. Keep only prose that changes a decision. Tell it to do the thing and skip the reason. Explain only when the rule is confusing without one. Match tone to scope. Point at structural sources (types, READMEs, config) per the **encode-lessons-in-structure** principle skill. Delegate to other skills by path. Don't restate. A workflow you keep hitting but isn't captured → propose a new skill.

**Reply:** summary of the skill, key design decisions, validation notes.
