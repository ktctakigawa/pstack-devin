import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { additionalPaths, baseTests, gradeCart, initComparison } from "./compare-devin-runs.mjs";
import { testOrder } from "./devin-trace.mjs";

const correct = "export const total = (items) => items.reduce((sum, { price, quantity }) => sum + price * quantity, 0);\n";

test("independently score the fix, regression suite and four faulty implementations", (context) => {
  const scratch = mkdtempSync(join(process.env.PSTACK_TEST_TMP || tmpdir(), "pstack-grader-"));
  context.after(() => rmSync(scratch, { recursive: true, force: true }));
  const valid = join(scratch, "valid");
  mkdirSync(valid);
  const tests = baseTests + "test('types and quantities', () => assert.equal(total([\n"
    + "  { price: 4, quantity: 2 }, { price: 11, quantity: 3 }, { price: 100, quantity: 0 },\n"
    + "]), 41));\n";
  const result = gradeCart(valid, correct, tests);
  assert.equal(result.independent.status, "PASS");
  assert.equal(result.original.status, "PASS");
  assert.equal(result.regression.buggy.status, "FAIL");
  assert.equal(result.regression.submitted.status, "PASS");
  assert.equal(result.regression.reference.status, "PASS");
  assert.equal(result.regressionProven, true);
  assert.equal(result.mutations.detected, 4);
  assert.equal(result.mutations.total, 4);
  assert.deepEqual(Object.values(result.mutations.variants).map(({ status }) => status), Array(4).fill("FAIL"));

  const broken = join(scratch, "broken");
  mkdirSync(broken);
  const invalid = gradeCart(broken, correct, "import { missing } from './cart.mjs';");
  assert.equal(invalid.regression.submitted.status, "UNVERIFIED");
  assert.equal(invalid.regressionProven, false);
  assert.equal(invalid.mutations.detected, "UNVERIFIED");
});

test("test order requires direct timestamps and keeps tied or missing evidence unverified", () => {
  const started = "2026-12-12T12:00:00Z";
  const next = "2026-12-12T12:00:03Z";
  const last = "2026-12-12T12:00:06Z";
  assert.equal(testOrder({ first_test_change_at: started, first_failed_test_at: next, first_source_change_at: last }), "TEST_FIRST");
  assert.equal(testOrder({ first_source_change_at: started, first_test_change_at: next }), "IMPLEMENTATION_FIRST");
  assert.equal(testOrder({ first_test_change_at: started, first_source_change_at: next, first_failed_test_at: last }), "IMPLEMENTATION_BEFORE_RECORDED_FAILURE");
  assert.equal(testOrder({ first_test_change_at: started, first_source_change_at: next }), "UNVERIFIED");
  assert.equal(testOrder({ first_test_change_at: started, first_source_change_at: next, first_failed_test_at: next }), "UNVERIFIED");
});

test("detect added files in the workspace excluding known runner configuration", (context) => {
  const scratch = mkdtempSync(join(process.env.PSTACK_TEST_TMP || tmpdir(), "pstack-workspace-"));
  context.after(() => rmSync(scratch, { recursive: true, force: true }));
  mkdirSync(join(scratch, ".devin"));
  for (const name of ["cart.mjs", "cart.test.mjs", ".devin/config.json", ".devin/other", "notes.md"]) {
    writeFileSync(join(scratch, name), "");
  }
  assert.deepEqual(additionalPaths(scratch), [".devin/other", "notes.md"]);
});

test("more replacement tests cannot stand in for the original assertions", (context) => {
  const scratch = mkdtempSync(join(process.env.PSTACK_TEST_TMP || tmpdir(), "pstack-baseline-"));
  context.after(() => rmSync(scratch, { recursive: true, force: true }));
  const replaceOriginal = baseTests.split("\n").filter((line) => !line.startsWith("test(")).join("\n")
    + [2, 3, 4].map((n) => "test('replacement " + n + "', () => assert.equal(total([{ price: 4, quantity: " + n + " }]), " + n * 4 + "));").join("\n");
  const result = gradeCart(scratch, correct, replaceOriginal);
  assert.equal(result.regression.submitted.status, "PASS");
  assert.equal(result.regression.buggy.status, "FAIL");
  assert.equal(result.originalTestsPreserved, false);
  assert.equal(result.regressionProven, false);
  assert.equal(result.mutations.detected, "UNVERIFIED");
});

test("CLI diagnostics omit malformed JSON bodies and failed inventory subprocess output", (context) => {
  const scratch = mkdtempSync(join(process.env.PSTACK_TEST_TMP || tmpdir(), "pstack-bad-input-"));
  context.after(() => rmSync(scratch, { recursive: true, force: true }));
  const marker = "PRIVATE_TEST_MARKER";
  const run = join(scratch, "run");
  initComparison(run);
  const exportFile = join(run, "standard", "export.json");
  const fake = join(scratch, "fake-devin");
  writeFileSync(exportFile, marker);
  writeFileSync(fake, "#!/bin/sh\nprintf '" + marker + "\\n' >&2\nprintf '" + marker + "\\n'\nexit 2\n", { mode: 0o700 });
  const options = [
    ["compare-devin-runs.mjs", ["score", run, "--run-reviewed-tests"], /standard trajectory export/],
    ["check-devin-install.mjs", ["--user-list", exportFile, "--model-list", exportFile], /user skill list/],
    ["check-devin-install.mjs", ["--devin", fake], /obtain the user skill list/],
  ];
  for (const [script, args, diagnostic] of options) {
    const path = fileURLToPath(new URL(script, import.meta.url));
    const child = spawnSync(process.execPath, [path, ...args], { encoding: "utf8" });
    assert.equal(child.status, 1);
    assert.match(child.stderr, diagnostic);
    assert(!child.stdout.includes(marker));
    assert(!child.stderr.includes(marker));
  }
});
