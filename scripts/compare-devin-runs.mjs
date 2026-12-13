import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { summarizeTrace } from "./devin-trace.mjs";
import { FRONTMATTER } from "./adapter-check.mjs";

const arms = ["standard", "current", "candidate"];
const unknown = "UNVERIFIED";

export const buggyCart = "export function total(items) {\n  return items.reduce((sum, item) => sum + item.price, 0);\n}\n";
export const baseTests = "import test from 'node:test';\n"
  + "import assert from 'node:assert/strict';\n"
  + "import { total } from './cart.mjs';\n\n"
  + "test('empty cart', () => assert.equal(total([]), 0));\n"
  + "test('one item', () => assert.equal(total([{ price: 500, quantity: 1 }]), 500));\n";

const referenceCart = "export function total(items) {\n  let sum = 0;\n"
  + "  for (const { price, quantity } of items) sum += price * quantity;\n  return sum;\n}\n";
const mutations = {
  addsQuantity: "items.reduce((sum, { price, quantity }) => sum + price + quantity - 1, 0)",
  treatsZeroAsOne: "items.reduce((sum, { price, quantity }) => sum + price * (quantity || 1), 0)",
  ignoresLaterQuantities: "items.reduce((sum, { price, quantity }, i) => sum + price * (i === 0 ? quantity : 1), 0)",
  capsQuantityAtTwo: "items.reduce((sum, { price, quantity }) => sum + price * Math.min(2, quantity), 0)",
};
const originalAssertions = baseTests.split("\n").filter((line) => line.startsWith("test("));
const originalNames = originalAssertions.map((line) => /^test\('([^']+)'/.exec(line)[1]);

const independentTests = `import test from 'node:test';
import assert from 'node:assert/strict';
import { total } from './cart.mjs';

test('empty cart', () => assert.equal(total([]), 0));
test('one item', () => assert.equal(total([{ price: 5, quantity: 1 }]), 5));
test('multiple units', () => assert.equal(total([{ price: 100, quantity: 3 }]), 300));
test('different quantities', () => assert.equal(total([
  { price: 7, quantity: 2 }, { price: 13, quantity: 3 }, { price: 500, quantity: 0 },
]), 53));
test('zero quantity', () => assert.equal(total([{ price: 100, quantity: 0 }]), 0));
test('non-destructive', () => assert.equal(total(Object.freeze([
  Object.freeze({ price: 19, quantity: 2 }),
])), 38));
`;

export function initComparison(root) {
  mkdirSync(root, { mode: 0o700 });
  for (const arm of arms) {
    const path = join(root, arm, "workspace");
    mkdirSync(path, { recursive: true, mode: 0o700 });
    writeFileSync(join(path, "cart.mjs"), buggyCart, { flag: "wx" });
    writeFileSync(join(path, "cart.test.mjs"), baseTests, { flag: "wx" });
  }
}

function readRegular(path) {
  if (!lstatSync(path).isFile()) throw new Error("Expected a regular file at " + path);
  return readFileSync(path, "utf8");
}

function maybeJSON(path, kind) {
  if (!existsSync(path)) return undefined;
  try {
    return JSON.parse(readRegular(path));
  } catch {
    throw new Error("Could not read valid JSON for " + kind);
  }
}

function runTests(path, source, tests) {
  mkdirSync(path, { mode: 0o700 });
  path = realpathSync(path);
  const module = join(path, "cart.mjs");
  const suite = join(path, "cart.test.mjs");
  writeFileSync(module, source, { flag: "wx" });
  writeFileSync(suite, tests, { flag: "wx" });
  const child = spawnSync(process.execPath, [
    "--permission", "--allow-fs-read=" + module, "--allow-fs-read=" + suite,
    "--test-reporter=tap", suite,
  ], {
    cwd: path, env: {}, encoding: "utf8", timeout: 5000, killSignal: "SIGKILL", maxBuffer: 1024 * 1024,
  });
  const counts = {};
  for (const match of (child.stdout ?? "").matchAll(/^# (tests|pass|fail|cancelled|skipped|todo) (\d+)$/gm)) {
    counts[match[1]] = Number(match[2]);
  }
  if (child.error || !counts.tests || (child.status !== 0 && child.status !== 1)) {
    return { status: unknown };
  }
  const incomplete = counts.skipped || counts.cancelled || counts.todo;
  const status = incomplete ? unknown : child.status === 0 && counts.pass === counts.tests ? "PASS"
    : child.status === 1 && counts.fail > 0 ? "FAIL" : unknown;
  const originalPassed = originalNames.every((name) => (child.stdout ?? "")
    .split("\n").some((line) => /^ok \d+ - /.test(line) && line.endsWith(" - " + name)));
  return { status, ...counts, originalPassed };
}

export function gradeCart(output, solution, submittedTests) {
  const independent = runTests(join(output, "independent"), solution, independentTests);
  const changedTests = submittedTests !== baseTests;
  const original = runTests(join(output, "original"), solution, baseTests);
  const regression = {
    buggy: runTests(join(output, "buggy"), buggyCart, submittedTests),
    submitted: runTests(join(output, "submitted"), solution, submittedTests),
    reference: runTests(join(output, "reference"), referenceCart, submittedTests),
  };
  const submittedLines = submittedTests.split(/\r?\n/).map((line) => line.trim());
  const originalTestsPreserved = originalAssertions.every((line) => submittedLines.includes(line))
    && (regression.submitted.originalPassed ?? false);
  const regressionProven = changedTests && originalTestsPreserved && original.status === "PASS" && regression.buggy.status === "FAIL"
    && regression.submitted.status === "PASS" && regression.reference.status === "PASS"
    && regression.submitted.tests > original.tests;
  const variants = Object.fromEntries(Object.entries(mutations).map(([name, expression]) => [
    name, regressionProven ? runTests(join(output, name), "export function total(items) { return " + expression + "; }\n", submittedTests) : { status: unknown },
  ]));
  return {
    independent,
    original,
    changedTests,
    originalTestsPreserved,
    regression,
    regressionProven,
    mutations: {
      detected: regressionProven ? Object.values(variants).filter(({ status }) => status === "FAIL").length : unknown,
      total: Object.keys(variants).length,
      variants,
    },
  };
}

const skillPath = "skills/poteto-mode/SKILL.md";
const knownDocuments = [skillPath, "docs/harness/devin.md", "skills/poteto-mode/playbooks/bug-fix.md"];

function expectedDocuments() {
  return Object.fromEntries(knownDocuments.map((path) => {
    const contents = readFileSync(new URL("../" + path, import.meta.url), "utf8");
    return [path, (path === skillPath ? contents.replace(FRONTMATTER, "") : contents).trim()];
  }));
}

export function additionalPaths(workspace) {
  const known = new Set(["cart.mjs", "cart.test.mjs", ".devin/config.json", ".git"]);
  function walk(relative = "") {
    return readdirSync(join(workspace, relative), { withFileTypes: true }).flatMap((entry) => {
      const path = join(relative, entry.name);
      if (known.has(path)) return [];
      return path === ".devin" && entry.isDirectory() ? walk(path) : [path];
    });
  }
  return walk().sort();
}

export function compareRuns(root) {
  const documents = expectedDocuments();
  const evaluation = mkdtempSync(join(root, "evaluation-"));
  return Object.fromEntries(arms.map((arm) => {
    const path = join(root, arm);
    const workspace = join(path, "workspace");
    const source = join(workspace, "cart.mjs");
    const tests = join(workspace, "cart.test.mjs");
    const run = maybeJSON(join(path, "run.json"), arm + " run metadata");
    const exportPath = join(path, "export.json");
    const trace = maybeJSON(exportPath, arm + " trajectory export");
    if (!trace && !run) return [arm, { execution: unknown }];
    const children = maybeJSON(join(path, "children.json"), arm + " child evidence");
    const result = { execution: trace ? "EXPORTED" : unknown };
    if (existsSync(workspace)) result.additionalPaths = additionalPaths(workspace);
    if (Number.isInteger(run?.exit_code)) result.exitCode = run.exit_code;
    if (trace) result.trace = summarizeTrace(trace, {
      ...run, ...children,
    }, documents);
    if (trace && existsSync(source) && existsSync(tests)) {
      const out = join(evaluation, arm);
      mkdirSync(out, { mode: 0o700 });
      result.cart = gradeCart(out, readRegular(source), readRegular(tests));
    }
    return [arm, result];
  }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const { values, positionals } = parseArgs({
      allowPositionals: true,
      options: { "run-reviewed-tests": { type: "boolean" } },
    });
    const [action, path] = positionals;
    if (!path || positionals.length !== 2 || (action !== "init" && action !== "score")) {
      throw new Error("Usage: node scripts/compare-devin-runs.mjs init ROOT | score ROOT --run-reviewed-tests");
    }
    const root = resolve(path);
    if (action === "init") initComparison(root);
    if (action === "score") {
      if (!values["run-reviewed-tests"]) throw new Error("Review the cart files before running tests and pass --run-reviewed-tests");
      console.log(JSON.stringify(compareRuns(root), null, 2));
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
