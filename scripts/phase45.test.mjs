import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { journal, normalizeSnapshot } from "../devin/skills/benny/journal.mjs";
import { buildCloudTrial, validateCloudTrial } from "./build-devin-cloud-trial.mjs";
import { checkInstall } from "./check-devin-install.mjs";
import { prepareRelease, verifyRelease } from "./devin-release.mjs";

const repository = fileURLToPath(new URL("../", import.meta.url));
const journalPath = fileURLToPath(new URL("../devin/skills/benny/journal.mjs", import.meta.url));
const old = "9c0e8516";
const current = "090bbf6c";
const revision = (ref) => execFileSync("git", ["rev-parse", ref], { cwd: repository, encoding: "utf8" }).trim();
const stamp = (seconds) => seconds + ".000001";
const markerText = "Observed symptom and outcome.\n[benny:bug]";

function scratch(context) {
  const path = mkdtempSync(join(process.env.PSTACK_TEST_TMP || tmpdir(), "pstack-phase45-"));
  context.after(() => rmSync(path, { recursive: true, force: true }));
  return path;
}

function report(replies = []) {
  const config = {
    repository: "https://github.com/example/project",
    origin: "git@github.com:EXAMPLE/PROJECT.git",
    workspace: "T123",
    channel: "C123",
    poster: "U123",
    identity: "U123",
    connected: true,
    markers: { bug: "[benny:bug]", performance: "[benny:performance]", other: "[benny:other]" },
    footerLines: ["Verified connector footer"],
    trackerAttribute: "issue",
  };
  return { config, thread: {
    workspace: "T123", channel: "C123", ts: stamp(10), messages: [{ ts: stamp(10), user: "U234", text: "Synthetic report" }, ...replies],
  } };
}

function call(root, operation, data, extra = {}) {
  return journal(root, operation, { ...data, ...extra });
}

test("accept only verified authors, exact terminal markers and verified literal footers", () => {
  const values = [
    ["U234", markerText],
    ["U123", markerText + "\nUnknown footer"],
    ["U123", markerText + "\n[benny:bug]"],
    ["U123", "[benny:other] issue=https://tracker.example/123"],
    ["U123", "[benny:bug] tracker=https://tracker.example/123"],
    ["U123", "[benny:bug] issue=https://tracker.example/123?token=bad"],
    ["U123", "[benny:bug] issue=https://tracker.example/123\nVerified connector footer"],
  ];
  values.forEach(([user, text], i) => {
    const sample = report([{ ts: stamp(11), user, text }]);
    const snap = normalizeSnapshot(sample.config, sample.thread);
    assert.equal(snap.lastVerdict?.type, i === values.length - 1 ? "bug" : undefined);
  });
  const sample = report();
  assert.throws(() => normalizeSnapshot({ ...sample.config, poster: "U234" }, sample.thread), /posting identity/);
  assert.throws(() => normalizeSnapshot({ ...sample.config, origin: "ssh://git@github.com:2222/example/project.git" }, sample.thread), /origin differ/);
});

test("Benny keeps confirmed operations distinct from incomplete reproduction and rejects stale selection", (context) => {
  const root = join(scratch(context), "journal");
  const before = report();
  const selectedDigest = call(root, "inspect", before).digest;
  assert.equal(existsSync(root), false);
  const changedConfig = { ...before, config: { ...before.config, trackerAttribute: "custom" } };
  assert.throws(() => call(root, "acquire", changedConfig, { selectedDigest }), /changed since/);
  const { token } = call(root, "acquire", before, { selectedDigest });
  const prepare = { token, action: "verdict", kind: "slack-verdict", expectedType: "bug", expectedText: markerText };
  assert.equal(call(root, "prepare", before, prepare).status, "PENDING");
  assert.throws(() => call(root, "prepare", before, prepare), /reconciliation/);
  const wrong = report([{ ts: stamp(11), user: "U123", text: "Different verdict.\n[benny:bug]" }]);
  assert.throws(() => call(root, "confirm", wrong, { token, action: "verdict", reference: stamp(11) }), /ambiguous/);

  const after = report([{ ts: stamp(11), user: "U123", text: markerText + "\nVerified connector footer" }]);
  assert.equal(call(root, "confirm", after, { token, action: "verdict", reference: stamp(11) }).status, "CONFIRMED");
  assert.equal(call(root, "inspect", after).classification, "REPRO_NOT_COMPLETED");
  assert.equal(call(root, "prepare", after, { token, action: "repro-outcome", kind: "local" }).status, "PENDING");
  assert.equal(call(root, "confirm", after, { token, action: "repro-outcome", reference: "done" }).status, "CONFIRMED");
  assert.equal(call(root, "inspect", after).classification, "HANDLED");
  call(root, "release", after, { token });
  assert.throws(() => call(root, "acquire", before, { selectedDigest }), /predates a confirmed verdict/);
  assert.equal(call(root, "inspect", report([
    { ts: stamp(12), user: "U234", text: "Later reply" },
    { ts: stamp(11), user: "U123", text: markerText },
  ])).classification, "RECHECK");
  const noHistory = join(scratch(context), "elsewhere");
  assert.equal(call(noHistory, "inspect", after).classification, "HANDLED");
  const stateFiles = readdirSync(root).filter((entry) => entry.endsWith(".json"));
  assert.equal(stateFiles.some((file) => readFileSync(join(root, file), "utf8").includes("Observed symptom")), false);
  assert.equal(lstatSync(join(root, stateFiles[0])).mode & 0o077, 0);
});

test("two Benny processes cannot acquire the same report and pending survives interruption", async (context) => {
  const root = join(scratch(context), "journal");
  const before = report();
  const selectedDigest = call(root, "inspect", before).digest;
  function acquire() {
    return new Promise((resolve, reject) => {
      const child = spawn(process.execPath, [journalPath, "acquire"], {
        env: { ...process.env, PSTACK_BENNY_STATE_DIR: root }, stdio: ["pipe", "pipe", "ignore"],
      });
      let stdout = "";
      child.stdout.on("data", (chunk) => { stdout += chunk; });
      child.on("error", reject);
      child.on("close", (code) => resolve({ code, stdout }));
      child.stdin.end(JSON.stringify({ ...before, selectedDigest }));
    });
  }
  const results = await Promise.all([acquire(), acquire()]);
  assert.deepEqual(results.map(({ code }) => code).sort(), [0, 1]);
  const { token } = JSON.parse(results.find(({ code }) => code === 0).stdout);
  call(root, "prepare", before, { token, action: "tracker", kind: "external" });
  assert.equal(call(root, "status", before).locked, true);
  assert.throws(() => call(root, "recover", before, { token }), /operator/);
  assert.equal(call(root, "recover", before, { token, operatorConfirmedStopped: true }).pending, true);
  const next = call(root, "acquire", before, { selectedDigest });
  assert.equal(next.recoveryOnly, true);
  assert.throws(() => call(root, "prepare", before, { token: next.token, action: "tracker", kind: "external" }), /reconciliation/);
  assert.equal(call(root, "confirm", before, { token: next.token, action: "tracker", reference: "https://tracker.example/123" }).status, "CONFIRMED");
  assert.throws(() => call(root, "prepare", before, { token: next.token, action: "tracker", kind: "external" }), /already confirmed/);
  call(root, "release", before, { token: next.token });
});

test("journal binds pending Slack work to the prepared configuration, identity and body", (context) => {
  const root = scratch(context);
  const before = report();
  const { token } = call(root, "acquire", before, { selectedDigest: call(root, "inspect", before).digest });
  assert.throws(() => call(root, "prepare", before, {
    token, action: "reply", kind: "slack-reply", expectedText: markerText,
  }), /prepared as slack-verdict/);
  const expectedText = "Reply as prepared";
  call(root, "prepare", before, { token, action: "reply", kind: "slack-reply", expectedText });
  const right = report([{ ts: stamp(11), user: "U123", text: expectedText + "\nVerified connector footer" }]);
  const wrong = report([{ ts: stamp(11), user: "U123", text: "Different reply" }]);
  const differentUser = report([{ ts: stamp(11), user: "U555", text: expectedText }]);
  differentUser.config.poster = differentUser.config.identity = "U555";
  const differentRules = { ...right, config: { ...right.config, trackerAttribute: "ticket" } };
  const args = { token, action: "reply", reference: stamp(11) };
  assert.throws(() => call(root, "confirm", wrong, args), /ambiguous/);
  for (const sample of [differentUser, differentRules]) {
    assert.throws(() => call(root, "confirm", sample, args), /configuration changed/);
  }
  call(root, "release", before, { token });
  const replacement = call(root, "acquire", differentUser, { selectedDigest: call(root, "inspect", differentUser).digest });
  assert.throws(() => call(root, "confirm", differentUser, { ...args, token: replacement.token }), /unverified posting identity/);
  call(root, "release", differentUser, { token: replacement.token });
  const final = call(root, "acquire", right, { selectedDigest: call(root, "inspect", right).digest });
  const statePath = join(root, readdirSync(root).find((entry) => entry.endsWith(".json")));
  const state = JSON.parse(readFileSync(statePath));
  const { expected } = state.pending;
  delete state.pending.expected;
  writeFileSync(statePath, JSON.stringify(state));
  assert.throws(() => call(root, "confirm", right, { ...args, token: final.token }), /ambiguous/);
  state.pending.expected = expected;
  writeFileSync(statePath, JSON.stringify(state));
  assert.equal(call(root, "confirm", right, { ...args, token: final.token }).status, "CONFIRMED");

  call(root, "prepare", right, { token: final.token, action: "verdict", kind: "slack-verdict", expectedText: markerText, expectedType: "bug" });
  const wrongVerdict = report([
    { ts: stamp(11), user: "U123", text: expectedText + "\nVerified connector footer" },
    { ts: stamp(12), user: "U555", text: markerText },
  ]);
  wrongVerdict.config.poster = wrongVerdict.config.identity = "U555";
  call(root, "release", right, { token: final.token });
  const switched = call(root, "acquire", wrongVerdict, { selectedDigest: call(root, "inspect", wrongVerdict).digest });
  assert.throws(() => call(root, "confirm", wrongVerdict, {
    token: switched.token, action: "verdict", reference: stamp(12),
  }), /unverified posting identity/);
});

test("rejected operations permit separate compensation and require a new explicit selection to retry", (context) => {
  const root = scratch(context);
  const original = report();
  const selectedDigest = call(root, "inspect", original).digest;
  const { token } = call(root, "acquire", original, { selectedDigest });
  const args = { token, action: "verdict", kind: "slack-verdict", expectedText: markerText, expectedType: "bug" };
  call(root, "prepare", original, args);
  assert.throws(() => call(root, "resolve-rejected", original, { ...args, proof: "timeout" }), /definite rejection/);
  const changed = report([{ ts: stamp(11), user: "U234", text: "New reply" }]);
  assert.throws(() => call(root, "resolve-rejected", changed, { ...args, proof: "connector-rejected" }), /unchanged fresh snapshot/);
  assert.equal(call(root, "resolve-rejected", original, { ...args, proof: "connector-rejected" }).status, "REJECTED");
  assert.throws(() => call(root, "prepare", original, { ...args, retryRejected: true }), /new explicit selection/);
  call(root, "prepare", original, { token, action: "cancel-tracker-issue", kind: "external" });
  call(root, "confirm", original, { token, action: "cancel-tracker-issue", reference: "https://tracker.example/123" });
  call(root, "release", original, { token });
  const next = call(root, "acquire", original, { selectedDigest });
  assert.throws(() => call(root, "prepare", original, { ...args, token: next.token }), /new explicit selection/);
  assert.equal(call(root, "prepare", original, { ...args, token: next.token, retryRejected: true }).status, "PENDING");
});

test("recovery removes only private lease scratch files and keeps unknown files intact", (context) => {
  const root = scratch(context);
  const before = report();
  const { token } = call(root, "acquire", before, { selectedDigest: call(root, "inspect", before).digest });
  const lock = join(root, readdirSync(root).find((entry) => entry.endsWith(".lock")));
  const scratchFile = join(lock, "lease.json.007807d4-08a8-4a39-8bd7-decda2465759");
  const unknown = join(lock, "unknown");
  writeFileSync(scratchFile, "interrupted rename", { mode: 0o600 });
  writeFileSync(unknown, "untouched", { mode: 0o600 });
  assert.throws(() => call(root, "recover", before, { token, operatorConfirmedStopped: true }), /unknown file/);
  assert(existsSync(scratchFile));
  assert(existsSync(join(lock, "lease.json")));
  rmSync(unknown);
  rmSync(scratchFile);
  symlinkSync(join(lock, "lease.json"), scratchFile);
  assert.throws(() => call(root, "recover", before, { token, operatorConfirmedStopped: true }), /unsafe file/);
  rmSync(scratchFile);
  writeFileSync(scratchFile, "interrupted rename", { mode: 0o600 });
  assert.equal(call(root, "recover", before, { token, operatorConfirmedStopped: true }).pending, false);
  assert.equal(existsSync(lock), false);
});

test("Benny's documented input works through a symlinked installation", (context) => {
  const root = scratch(context);
  const link = join(root, "linked-local-skill");
  symlinkSync(fileURLToPath(new URL("../skills/benny", import.meta.url)), link, "dir");
  const docs = readFileSync(join(repository, "docs/harness/devin-benny.md"), "utf8");
  const input = /~~~json\n([\s\S]*?)\n~~~/.exec(docs)?.[1];
  assert(input);
  const state = join(root, "unused");
  const result = execFileSync(process.execPath, [join(link, "journal.mjs"), "inspect"], {
    input, encoding: "utf8", env: { ...process.env, PSTACK_BENNY_STATE_DIR: state },
  });
  assert.equal(JSON.parse(result).classification, "UNHANDLED");
  assert.equal(existsSync(state), false);
});

function checkout(root, sha) {
  mkdirSync(root);
  const tar = execFileSync("git", ["archive", sha], { cwd: repository, maxBuffer: 32 * 1024 * 1024 });
  execFileSync("tar", ["-x", "-C", root], { input: tar });
}

test("release pins use full distribution SHA and verify exact installed runtime inventory", (context) => {
  const root = scratch(context);
  const known = revision(old);
  const candidate = revision(current);
  const options = join(root, "pins");
  prepareRelease(repository, known, candidate, options);
  for (const [phase, sha] of [["update", candidate], ["rollback", known]]) {
    assert.deepEqual(JSON.parse(readFileSync(join(options, phase, ".devin", "config.json"), "utf8")).requiredPlugins,
      [{ source: "github", repo: "ktctakigawa/pstack-devin", sha }]);
  }
  assert.throws(() => prepareRelease(repository, known, candidate, options), { code: "EEXIST" });
  const rejected = join(root, "not-made");
  assert.throws(() => prepareRelease(repository, known, revision("ad728dfc"), rejected), /not a pstack-devin distribution/);
  assert.equal(existsSync(rejected), false);
  const installed = join(root, "installed");
  checkout(installed, known);
  assert.deepEqual(verifyRelease(repository, known, installed).problems, []);
  assert(verifyRelease(repository, candidate, installed).problems.length > 0);
  writeFileSync(join(installed, "skills", "unexpected.key"), "synthetic");
  chmodSync(join(installed, "skills", "bro", "SKILL.md"), 0o755);
  mkdirSync(join(installed, "skills", "unexpected-directory"));
  assert(verifyRelease(repository, known, installed).problems.includes("skills/unexpected.key"));
  assert(verifyRelease(repository, known, installed).problems.includes("skills/unexpected-directory/"));
  assert(verifyRelease(repository, known, installed).problems.includes("skills/bro/SKILL.md"));
  const extras = ["hooks.json", ".mcp.json", "AGENTS.md", "docs/other-devin-workflows.md"];
  for (const extra of extras) writeFileSync(join(installed, extra), "unexpected configuration");
  symlinkSync(join(installed, "skills"), join(installed, "rules"), "dir");
  const problems = verifyRelease(repository, known, installed).problems;
  for (const extra of [...extras, "rules/"]) assert(problems.includes(extra));
});

test("old installs can omit optional companions but only if the expected release also omits them", (context) => {
  const root = scratch(context);
  const known = revision(old);
  const expected = join(root, "expected");
  const installed = join(root, "installed");
  checkout(expected, known);
  checkout(installed, known);
  const user = readdirSync(join(installed, "skills")).map((name) => {
    const base_dir = join(installed, "skills", name);
    const model = !/^disable-model-invocation:\s*true\s*$/m.test(readFileSync(join(base_dir, "SKILL.md"), "utf8"));
    return { name: "pstack:" + name, base_dir, triggers: model ? ["user", "model"] : ["user"] };
  });
  const lists = { user, model: user.filter(({ triggers }) => triggers.includes("model")) };
  assert.deepEqual(checkInstall(lists, { expected, root: installed }).problems, []);
  writeFileSync(join(installed, "docs", "other-devin-workflows.md"), "unexpected helper");
  assert(checkInstall(lists, { expected, root: installed }).problems.some((problem) => problem.includes("other-devin-workflows.md")));
});

test("Cloud builder has an explicit inventory and excludes unexpected and symlink files", (context) => {
  const root = scratch(context);
  const output = join(root, "cloud");
  const before = readFileSync(join(repository, ".devin-plugin", "plugin.json"));
  const built = buildCloudTrial(repository, output);
  assert.equal(built.cloudRuntime, "UNVERIFIED");
  assert.equal(built.files, 8);
  assert.deepEqual(validateCloudTrial(output), built);
  assert(readFileSync(join(repository, ".devin-plugin", "plugin.json")).equals(before));
  assert.equal(existsSync(join(output, "skills", "benny")), false);
  assert.throws(() => buildCloudTrial(repository, output), { code: "EEXIST" });
  const manifest = join(output, ".devin-plugin", "plugin.json");
  const clean = readFileSync(manifest);
  writeFileSync(manifest, "PRIVATE_MALFORMED_MANIFEST");
  assert.throws(() => validateCloudTrial(output), { message: "Cloud trial manifest is not valid JSON" });
  const badRepo = join(root, "bad-repo");
  mkdirSync(join(badRepo, ".devin-plugin"), { recursive: true });
  writeFileSync(join(badRepo, ".devin-plugin", "plugin.json"), "PRIVATE_MALFORMED_MANIFEST");
  assert.throws(() => buildCloudTrial(badRepo, join(root, "unused")), { message: "Cloud trial manifest is not valid JSON" });
  writeFileSync(manifest, clean);
  const portable = join(output, "skills", "bro", "SKILL.md");
  const original = readFileSync(portable, "utf8");
  writeFileSync(portable, original.replace("disable-model-invocation: true", "disable-model-invocation: false"));
  assert.throws(() => validateCloudTrial(output), /user-invoked/);
  writeFileSync(portable, original + "\nReplacement text");
  assert.throws(() => validateCloudTrial(output), /content differs/);
  writeFileSync(portable, original);
  symlinkSync(join(output, "LICENSE"), join(output, "secrets"));
  assert.throws(() => validateCloudTrial(output), /non-regular/);
});
