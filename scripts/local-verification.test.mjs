import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { checkInstall } from "./check-devin-install.mjs";
import { inspectSkillDocuments, summarizeTrace } from "./devin-trace.mjs";
import { reviewUpstream, scanPatch } from "./review-upstream.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));

function inventory() {
  const files = readdirSync(join(root, "skills"), { withFileTypes: true }).filter((entry) => entry.isDirectory());
  const user = files.map(({ name }) => {
    const base_dir = join(root, "skills", name);
    const markdown = readFileSync(join(base_dir, "SKILL.md"), "utf8");
    const triggers = /^disable-model-invocation:\s*true\s*$/m.test(markdown) ? ["user"] : ["user", "model"];
    return { name: "pstack:" + name, base_dir, triggers };
  });
  return { user, model: user.filter(({ triggers }) => triggers.includes("model")) };
}

test("verify all installed skills and both triggers against the expected root", () => {
  const lists = inventory();
  const result = checkInstall(lists, { expected: root, root });
  assert.deepEqual(result.problems, []);
  assert.equal(result.counts.user, lists.user.length);
  assert.equal(result.counts.model, lists.model.length);
});

test("fail for duplicates, warnings, bad triggers, stale/mixed source and absent inventory", () => {
  const lists = inventory();
  lists.model.push({ ...lists.model[0], warnings: ["warning"], base_dir: root, triggers: ["model"] });
  const problems = checkInstall(lists, { expected: root, root }).problems.join("\n");
  assert.match(problems, /duplicate/);
  assert.match(problems, /diagnostics/);
  assert.match(problems, /activation/);
  assert.match(problems, /source layout/);
  assert.match(checkInstall(lists, { absent: true }).problems.join("\n"), /unexpected/);
  assert.deepEqual(checkInstall({ user: [], model: [] }, { absent: true }).problems, []);
});

test("recognize a local namespace, expose the invocation and reject a duplicate distribution", () => {
  const lists = inventory();
  const local = Object.fromEntries(Object.entries(lists).map(([trigger, entries]) => [trigger,
    entries.map((entry) => ({ ...entry, name: entry.name.replace("pstack:", "parent/local-checkout:") })),
  ]));
  const result = checkInstall(local, { expected: root, root });
  assert.deepEqual(result.problems, []);
  assert(result.commands.user.includes("/parent/local-checkout:poteto-mode"));
  assert.match(checkInstall(local, { absent: true }).problems.join("\n"), /unexpected/);
  local.user.push(lists.user[0]);
  assert.match(checkInstall(local, { expected: root }).problems.join("\n"), /duplicate/);
});

test("scan only added content and keep unknown/unclassified lines alongside recognized terms", () => {
  const result = scanPatch([
    "@@ -3,2 +3,3 @@",
    "-See .cursor/foo",
    " Ordinary context.",
    "+Use `Task` and `FancyWidget`",
    "+New ordinary wording.",
  ].join("\n"));
  assert.equal(result.known[0].line, 4);
  assert.equal(result.candidates[0].line, 4);
  assert.deepEqual(result.candidates[0].terms, ["`FancyWidget`"]);
  assert.deepEqual(result.unclassified, [5]);
});

test("review a real mirror update and compare a revision to itself", () => {
  const result = reviewUpstream(root, "47461150", "ad728dfc");
  const added = result.files.find(({ path }) => path === "skills/no-prose/SKILL.md");
  assert.equal(added.status, "A");
  assert(added.known.flatMap(({ terms }) => terms).includes(".cursor/skills/"));
  assert(result.files.some(({ path }) => path === "skills/poteto-mode/playbooks/eval.md"));
  assert.deepEqual(result.problems, []);
  assert.deepEqual(reviewUpstream(root, "ad728dfc", "ad728dfc").files, []);
  assert.throws(() => reviewUpstream(root, "--help", "ad728dfc"));
});

function trajectory() {
  return {
    session_id: "parent",
    steps: [
      {
        source: "agent", step_id: 1, model_name: "model-real", timestamp: "2026-12-12T12:00:00Z",
        tool_calls: [{ tool_call_id: "spawn", function_name: "run_subagent", arguments: { profile: "explorer", is_background: true } }],
        observation: { results: [{ source_call_id: "spawn", content: "Background subagent started with agent_id=abcd. Private content" }] },
      },
      {
        source: "agent", step_id: 2, model_name: "model-real", timestamp: "2026-12-12T12:00:03Z",
        tool_calls: [{ tool_call_id: "read", function_name: "read_subagent", arguments: { agent_id: "abcd" } }],
        observation: { results: [{ source_call_id: "read", content: "Subagent abcd is still running. Private content" }] },
      },
      {
        source: "agent", step_id: 3, model_name: "model-real", timestamp: "2026-12-12T12:00:04Z",
        tool_calls: [{ tool_call_id: "read2", function_name: "read_subagent", arguments: { agent_id: "abcd" } }],
        observation: { results: [{ source_call_id: "read2", content: "Subagent abcd completed. Private content" }] },
      },
    ],
    final_metrics: { total_prompt_tokens: 12, total_completion_tokens: 3 },
  };
}

test("match child evidence by both session and agent ID and preserve missing evidence", () => {
  const trace = trajectory();
  const result = summarizeTrace(trace, {
    requested_model: "model-real",
    requested_profiles: { explorer: { model: "model-a", fast: true } },
    session_id: "parent",
    children: [{ agent_id: "abcd", model: "model-b", tools: ["read"], fast: false }],
    wall_ms: 4500,
  });
  assert.equal(result.modelStatus, "MATCH");
  const [child] = result.delegation;
  assert.deepEqual(child.reads.map(({ state }) => state), ["RUNNING", "COMPLETED"]);
  assert.equal(child.modelStatus, "MISMATCH");
  assert.equal(child.fastStatus, "MISMATCH");
  assert.deepEqual(child.tools, ["read"]);
  assert.equal(result.timing.wallMs, 4500);
  assert.equal(result.timing.traceSpanMs, 4000);
  assert.equal(result.usage.cachedTokens, "UNVERIFIED");
  assert.equal(result.testFirst, "UNVERIFIED");
  assert(!JSON.stringify(result).includes("Private content"));

  const otherSession = summarizeTrace(trace, { session_id: "other", children: [{ agent_id: "abcd", model: "model-b" }] });
  assert.equal(otherSession.delegation[0].runtimeModel, "UNVERIFIED");

  const wrongChild = summarizeTrace(trace, { session_id: "parent", children: [{ agent_id: "other", model: "model-b" }] });
  assert.equal(wrongChild.delegation[0].runtimeModel, "UNVERIFIED");
});

test("document evidence requires a complete activation or linked, successful read output", () => {
  const skill = "skills/poteto-mode/SKILL.md";
  const adapter = "docs/harness/devin.md";
  const playbook = "skills/poteto-mode/playbooks/bug-fix.md";
  const documents = { [skill]: "Full skill text", [adapter]: "Full adapter text", [playbook]: "Full playbook text" };
  const steps = [
    { step_id: 1, source: "user", message: documents[skill] + " Fix the bug" },
    {
      step_id: 2, source: "agent",
      tool_calls: [{ tool_call_id: "read", function_name: "exec", arguments: { command: "cat /pstack/" + adapter } }],
      observation: { results: [{ source_call_id: "read", content: "\n" + documents[adapter] + "\nExit code: 0" }] },
    },
    {
      step_id: 3, source: "agent", message: "I read " + playbook,
      tool_calls: [{ tool_call_id: "read2", function_name: "exec", arguments: { command: "cat /pstack/" + playbook } }],
      observation: { results: [{ source_call_id: "read2", content: "\n" + documents[playbook] + "\nExit code: 1" }] },
    },
  ];
  const result = inspectSkillDocuments({ steps }, documents);
  assert.deepEqual(result[skill], { status: "OBSERVED", step: 1 });
  assert.deepEqual(result[adapter], { status: "OBSERVED", step: 2 });
  assert.deepEqual(result[playbook], { status: "UNVERIFIED" });
  assert.deepEqual(inspectSkillDocuments({ steps }, { [adapter]: "Older adapter" })[adapter], { status: "UNVERIFIED" });
});

test("compare added known terms against the actual adapter and identify affected files", () => {
  const clean = readFileSync(join(root, "docs/harness/devin.md"), "utf8");
  const missing = clean.replaceAll(".cursor/skills/", ".unlisted/skills/");
  const result = reviewUpstream(root, "47461150", "ad728dfc", missing);
  assert(result.problems.some(({ message }) => message?.includes(".cursor/skills/")
    && message.includes("skills/no-prose/SKILL.md")));
});

test("compare built-in model inheritance to observed parent execution", () => {
  const trace = trajectory();
  trace.steps[0].tool_calls[0].arguments.profile = "subagent_general";
  const evidence = {
    requested_model: "different-request",
    session_id: "parent",
    children: [{ agent_id: "abcd", model: "model-real", tools: ["read"] }],
  };
  const observed = summarizeTrace(trace, evidence);
  assert.equal(observed.modelStatus, "MISMATCH");
  assert.equal(observed.delegation[0].modelStatus, "MATCH");
  const missing = structuredClone(trace);
  for (const step of missing.steps) delete step.model_name;
  assert.equal(summarizeTrace(missing, evidence).delegation[0].modelStatus, "UNVERIFIED");
});
