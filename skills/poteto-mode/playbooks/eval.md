### Eval

**You own the experiment design. Plan, blind, run, synthesize.**

**Non-negotiables for blinding:**

- No `eval`, `test`, `judge`, `experiment`, `rubric`, `score`, `compare`, `benchmark`, `candidate`, or `arena` in any directory, file, or prompt the candidate sees.
- The candidate prompt looks like an organic user request. State the goal, not the meta.
- No chain-eliciting cues. Don't ask the candidate to list which skills, principles, or files they applied. Ask for design notes generally and grade chain-following from code shape, not self-report.
- Sanitize directory and slug names. Use project-shaped names a user might pick.
- Don't tell the candidate other candidates exist.
- The judge can know it's judging but sees outputs by sanitized label only, never by model name.
- Comparing two variants: one judge scores both sets in a single pass on one scale, blind to which set each came from.

**Steps:**

1. **Frame.** State what variant is under test and what behavior counts as success. Write the rubric (3-6 concrete criteria) for the judge only. Hold it back from candidates.
2. **Set up sanitized environments.** Per-candidate working dir with the variant in place. Plant any context an organic task would have: a project skeleton, the skills the candidate would naturally read.
3. **Author one organic prompt.** What a user would type. No leakage of what's being measured.
4. **Spawn N parallel candidates** using available native profiles per the **arena** skill's Phase B and the Subagents section. Each works in its own sanitized directory or isolated environment containing the same input. Use the same prompt. Choose different models only when the installed host exposes those profiles and the account can use them. Record the actual profile/model for the experiment without exposing it to the candidates or judge. If the experiment specifically requires a model mix that is unavailable, report that gate as blocked instead of relabeling same-model runs.
5. **Spawn one blinded judge** per the **arena** skill's Phase C. Use a different model family only when available; if family diversity is required but unavailable, leave that gate unmet. Judge sees outputs by sanitized label and the rubric, never a model name.
6. **Verify tool use from accessible execution evidence.** Use the native session view, the supplied transcript, or an authorized `--export` ATIF file for each candidate. Read only this experiment's sessions. Do not guess a private session database path or scan other projects. Tool-call records can establish which files a candidate opened when the outcome or output is also present. A summary, final answer, Agent Memory entry, file list, or export that omits child tool calls cannot prove those actions. If raw evidence is unavailable, mark chain-following `UNVERIFIED`; score code quality separately from the artifacts you can inspect.
7. **Read every candidate output yourself** end to end. If a judge ran, compare its verdict and inspect any disagreement before synthesizing. Otherwise report the missing independent judgment and keep any required judgment gate unmet.

**Reply:** variant under test, rubric, per-candidate notes, judge's verdict or reason it did not run, your synthesis, remaining gates, and a recommendation for whether to promote the variant.
