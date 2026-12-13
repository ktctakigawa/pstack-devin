import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { activeFrontmatterKeys, mappingProblems, needsFrontmatterReview } from "./adapter-check.mjs";

const adapter = readFileSync(new URL("../docs/harness/devin.md", import.meta.url), "utf8");
const task = adapter.split("\n").find((line) => line.startsWith("| `Task` |"));

test("the existing adapter defines the reviewed mappings", () => {
  assert.deepEqual(mappingProblems(adapter), []);
});

test("a later mention of the correct tool does not make a wrong mapping correct", () => {
  const mutated = adapter.replace(task, task.replace("run_subagent", "todo_write")) + "\nUse `run_subagent` for `Task`.\n";
  assert.match(mappingProblems(mutated).join("\n"), /Task.*run_subagent/);
});

test("a prose mention, empty cell and duplicate mapping fail", () => {
  for (const replacement of ["Use `Task` in prose.", "| `Task` | |", task + "\n" + task]) {
    assert.match(mappingProblems(adapter.replace(task, replacement)).join("\n"), /Task/);
  }
});

test("only accept mappings in an active Cursor/Devin table", () => {
  const original = "\n| Cursor | Devin |\n| --- | --- |\n" + task;
  for (const fake of [
    "\n~~~md" + original + "\n~~~",
    "\n<!--" + original + "\n-->",
    "\n" + task,
    original.replace("| Cursor | Devin |", "| Other | Heading |"),
    original.replace("| --- | --- |", "| content | here |"),
  ]) {
    const invalid = adapter.replace(task, "").replace("## Tools\n", "## Tools\n" + fake + "\n");
    assert.match(mappingProblems(invalid).join("\n"), /Task.*run_subagent/);
  }
});

test("detect uniformly indented settings and report unsupported YAML forms", () => {
  assert.deepEqual(activeFrontmatterKeys("  name: sample\n  'model' : test\n  config:\n    agent: nested"), ["model"]);
  assert.equal(needsFrontmatterReview("  name: sample\n  'model' : test"), false);
  assert.equal(needsFrontmatterReview("{ name: sample, model: test }"), true);
  assert.equal(needsFrontmatterReview("<<: *imported\nname: sample"), true);
});
