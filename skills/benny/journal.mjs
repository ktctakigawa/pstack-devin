import { createHash, randomUUID } from "node:crypto";
import { readFileSync, lstatSync, mkdirSync, readdirSync, realpathSync, renameSync, rmdirSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { isAbsolute, join } from "node:path";
import { pathToFileURL } from "node:url";

const types = ["bug", "performance", "other"];
const slackId = /^[A-Z0-9]{2,35}$/;
const tsFormat = /^\d{1,16}\.\d{6}$/;
const actionFormat = /^[a-z][a-z0-9-]{0,49}$/;
const hash = (value) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const order = (ts) => BigInt(ts.replace(".", ""));
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function requireThat(condition, message) {
  if (!condition) throw new Error(message);
}

function repoIdentity(value) {
  if (typeof value !== "string") return undefined;
  const scp = /^(?:[^@/\s]+@)?([a-zA-Z0-9.-]+):([^/\s][^\s]*)$/.exec(value);
  let host;
  let path;
  if (scp && !value.includes("://")) {
    [, host, path] = scp;
  } else {
    try {
      const url = new URL(value);
      if (!["https:", "ssh:"].includes(url.protocol) || url.search || url.hash) return undefined;
      host = url.hostname + (url.port && !(url.protocol === "ssh:" && url.port === "22") ? ":" + url.port : "");
      path = url.pathname;
    } catch {
      return undefined;
    }
  }
  const ownerRepo = path.replace(/^\/+|\/+$/g, "").replace(/\.git$/, "");
  const levels = ownerRepo.split("/");
  if (levels.length < 2 || levels.some((level) => !/^[\w.-]+$/.test(level) || /^\.{1,2}$/.test(level))) return undefined;
  host = host.toLowerCase();
  return host + "/" + (host === "github.com" ? ownerRepo.toLowerCase() : ownerRepo);
}

function verdictText(text, markers, footerLines, trackerAttribute) {
  const lines = text.split(/\r?\n/);
  while (footerLines.includes(lines.at(-1))) lines.pop();
  const body = lines.join("\n");
  const finalLine = lines.at(-1);
  const count = types.reduce((total, type) => total + body.split(markers[type]).length - 1, 0);
  let type;
  if (count === 1) {
    for (const key of types) {
      const marker = markers[key];
      const withTracker = marker + " " + trackerAttribute + "=";
      if (finalLine === marker || (key !== "other" && finalLine?.startsWith(withTracker)
        && safeHttps(finalLine.slice(withTracker.length)))) type = key;
    }
  }
  return { type, bodyDigest: hash(body) };
}

export function normalizeSnapshot(config, thread) {
  const { workspace, channel, poster, identity, connected, markers, footerLines = [], trackerAttribute = "tracker" } = config ?? {};
  const repo = repoIdentity(config?.repository);
  requireThat(repo && repo === repoIdentity(config?.origin), "Configured repository and resolved origin differ");
  requireThat(connected === true && [workspace, channel, poster, identity].every((id) => typeof id === "string" && slackId.test(id))
    && poster === identity, "Slack connection, account or posting identity is unverified");
  requireThat(types.every((type) => typeof markers?.[type] === "string" && /^\[[a-zA-Z0-9_.:-]+\]$/.test(markers[type]))
    && new Set(types.map((type) => markers[type])).size === 3, "Configure three distinct verdict markers");
  requireThat(Array.isArray(footerLines) && footerLines.every((line) => typeof line === "string" && line.length > 0
    && !/[\r\n]/.test(line) && !types.some((type) => line.includes(markers[type]))), "Invalid verified connector footer");
  requireThat(typeof trackerAttribute === "string" && /^[a-zA-Z][a-zA-Z0-9_-]*$/.test(trackerAttribute), "Invalid tracker attribute");
  requireThat(thread?.workspace === workspace && thread?.channel === channel && typeof thread.ts === "string"
    && tsFormat.test(thread.ts) && Array.isArray(thread.messages) && thread.messages.length > 0,
  "Thread snapshot has the wrong Slack workspace, channel, timestamp or shape");
  const messages = thread.messages.map(({ ts, user, text, revision = "" }) => {
    requireThat(typeof ts === "string" && tsFormat.test(ts) && typeof user === "string" && slackId.test(user)
      && typeof text === "string" && typeof revision === "string",
    "Thread snapshot contains an invalid message");
    const { type, bodyDigest } = verdictText(text, markers, footerLines, trackerAttribute);
    const verdict = user === identity && type ? { type, ts } : undefined;
    return { ts, user, digest: hash([ts, user, text, revision]), bodyDigest, verdict };
  }).sort((a, b) => (order(a.ts) > order(b.ts) ? 1 : order(a.ts) < order(b.ts) ? -1 : 0));
  requireThat(messages[0].ts === thread.ts && new Set(messages.map(({ ts }) => ts)).size === messages.length,
    "Thread snapshot is incomplete or has duplicate timestamps");
  const lastVerdict = messages.slice(1).findLast(({ verdict }) => verdict)?.verdict;
  const needsRecheck = lastVerdict && messages.some(({ ts, user }) => order(ts) > order(lastVerdict.ts) && user !== identity);
  const selection = [workspace, channel, thread.ts, repo, identity, types.map((type) => markers[type]),
    footerLines, trackerAttribute];
  return {
    key: hash([workspace, channel, thread.ts, repo]),
    digest: hash([selection, ...messages.map(({ digest }) => digest)]),
    lastVerdict: lastVerdict ?? null,
    needsRecheck: Boolean(needsRecheck),
    messages: messages.map(({ ts, user, digest, bodyDigest }) => ({ ts, user, digest, bodyDigest })),
    identity,
    configuration: hash(selection),
  };
}

function safeHttps(value) {
  if (typeof value !== "string" || !/^https:\/\/[^\s<>]+$/.test(value)) return false;
  try {
    const url = new URL(value);
    return Boolean(url.hostname) && !url.username && !url.password && !url.search && !url.hash;
  } catch {
    return false;
  }
}

function readJson(path) {
  try {
    const stat = lstatSync(path);
    requireThat(stat.isFile() && !(stat.mode & 0o077), "Journal file is not private");
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return undefined;
    throw new Error("Journal is unreadable or unsafe");
  }
}

function save(path, data) {
  const scratch = path + "." + randomUUID();
  writeFileSync(scratch, JSON.stringify(data) + "\n", { mode: 0o600, flag: "wx", flush: true });
  renameSync(scratch, path);
}

function removeLock(lock) {
  const locked = lstatSync(lock);
  requireThat(locked.isDirectory() && !(locked.mode & 0o077), "The report lock is not private");
  const entries = readdirSync(lock);
  for (const name of entries) {
    requireThat(name === "lease.json" || /^lease\.json\.[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(name),
      "The report lock contains an unknown file. Review it manually");
    const file = lstatSync(join(lock, name));
    requireThat(file.isFile() && !(file.mode & 0o077), "The report lock contains an unsafe file. Review it manually");
  }
  for (const name of entries.filter((name) => name !== "lease.json")) unlinkSync(join(lock, name));
  if (entries.includes("lease.json")) unlinkSync(join(lock, "lease.json"));
  rmdirSync(lock);
}

function initialize(dir) {
  requireThat(isAbsolute(dir), "Journal state directory must be an absolute path");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const info = lstatSync(dir);
  requireThat(info.isDirectory() && !(info.mode & 0o077), "Journal state directory must be private");
}

function stateResult(state, snap) {
  let classification = snap.lastVerdict ? snap.needsRecheck ? "RECHECK" : "HANDLED" : "UNHANDLED";
  if (classification === "HANDLED" && snap.lastVerdict.type !== "other"
    && state.completed.some((op) => op.kind === "slack-verdict" && op.reference === snap.lastVerdict.ts)
    && !state.completed.some((op) => op.cycle === snap.lastVerdict.ts && op.action === "repro-outcome")) {
    classification = "REPRO_NOT_COMPLETED";
  }
  return { digest: snap.digest, verdict: snap.lastVerdict, classification,
    pending: state.pending ? { action: state.pending.action, kind: state.pending.kind } : null };
}

export function journal(dir, command, input) {
  const snap = normalizeSnapshot(input?.config, input?.thread);
  requireThat(isAbsolute(dir), "Journal state directory must be an absolute path");
  if (command !== "inspect" && command !== "status") initialize(dir);
  else {
    try {
      const info = lstatSync(dir);
      requireThat(info.isDirectory() && !(info.mode & 0o077), "Journal state directory must be private");
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  const lock = join(dir, snap.key + ".lock");
  const leaseFile = join(lock, "lease.json");
  const stateFile = join(dir, snap.key + ".json");
  const state = readJson(stateFile) ?? { completed: [], pending: null };
  if (command === "inspect" || command === "status") {
    let locked = false;
    try {
      locked = lstatSync(lock).isDirectory();
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
    return { ...stateResult(state, snap), locked };
  }
  if (command === "recover") {
    requireThat(input.operatorConfirmedStopped === true, "The operator must confirm that the previous run has stopped");
    const previous = readJson(leaseFile);
    if (previous) {
      requireThat(input.token === previous.token, "The interrupted lock token is required");
    }
    removeLock(lock);
    return { pending: Boolean(state.pending) };
  }
  if (command === "acquire") {
    requireThat(input.selectedDigest === snap.digest, "Thread changed since the report was selected");
    const { classification } = stateResult(state, snap);
    requireThat(state.pending || ["UNHANDLED", "RECHECK", "REPRO_NOT_COMPLETED"].includes(classification),
      "This report is already handled");
    try {
      mkdirSync(lock, { mode: 0o700 });
    } catch (error) {
      if (error.code === "EEXIST") throw new Error("Report has an active or interrupted lock. Review its state before resuming");
      throw error;
    }
    const current = readJson(stateFile) ?? { completed: [], pending: null };
    const lastConfirmedVerdict = current.completed.findLast((op) => op.kind === "slack-verdict");
    if (lastConfirmedVerdict && (!snap.lastVerdict || order(snap.lastVerdict.ts) < order(lastConfirmedVerdict.reference))) {
      rmdirSync(lock);
      throw new Error("Snapshot predates a confirmed verdict. Refresh it without resending");
    }
    const token = randomUUID();
    const cycle = snap.lastVerdict?.ts ?? "initial";
    save(leaseFile, { token, cycle, digest: snap.digest, configuration: snap.configuration });
    return { ...stateResult(current, snap), token, recoveryOnly: Boolean(current.pending) };
  }

  const lease = readJson(leaseFile);
  requireThat(lease && typeof input.token === "string" && input.token === lease.token, "The report lock is not owned by this run");
  if (command === "release") {
    removeLock(lock);
    return { pending: Boolean(state.pending) };
  }
  requireThat(lease.configuration === snap.configuration, "The posting identity or configuration changed");
  if (command === "prepare") {
    requireThat(!state.pending, "A previous operation needs reconciliation before any retry");
    requireThat(lease.digest === snap.digest, "Thread changed since selection or the last confirmed operation");
    requireThat(typeof input.action === "string" && actionFormat.test(input.action)
      && ["slack-verdict", "slack-reply", "external", "local"].includes(input.kind), "Invalid operation");
    requireThat(!state.completed.some((op) => op.cycle === lease.cycle && op.action === input.action),
      "Operation already confirmed for this verdict");
    const refusal = (state.rejected ?? []).findLast((op) => op.cycle === lease.cycle && op.action === input.action);
    requireThat(!refusal || (refusal.lease !== hash(lease.token) && input.retryRejected === true),
      "A rejected operation requires a new explicit selection");
    let expected;
    if (input.kind === "slack-verdict" || input.kind === "slack-reply") {
      requireThat(typeof input.expectedText === "string" && input.expectedText.trim(), "The planned Slack text is required");
      if (input.kind === "slack-verdict") {
        requireThat(!snap.lastVerdict || snap.needsRecheck, "A trusted verdict already exists for this report");
      }
      expected = verdictText(input.expectedText, input.config.markers, input.config.footerLines ?? [],
        input.config.trackerAttribute ?? "tracker");
      requireThat(input.kind === "slack-verdict" ? expected.type && expected.type === input.expectedType : !expected.type,
        input.kind === "slack-verdict" ? "Planned verdict must have the expected final marker"
          : "A verdict must be prepared as slack-verdict");
    }
    state.pending = { cycle: lease.cycle, action: input.action, kind: input.kind, digest: snap.digest, prior: snap.messages, expected,
      identity: snap.identity, configuration: snap.configuration };
    save(stateFile, state);
    return { action: input.action, status: "PENDING" };
  }
  if (command === "confirm" || command === "resolve-rejected") {
    const pending = state.pending;
    requireThat(pending && pending.action === input.action, "No matching pending operation");
    requireThat(pending.identity === snap.identity && pending.configuration === snap.configuration,
      "The pending operation has a different or unverified posting identity or configuration");
    if (command === "resolve-rejected") {
      requireThat(pending.kind !== "local" && ["connector-rejected", "never-dispatched"].includes(input.proof)
        && pending.digest === snap.digest, "A definite rejection and unchanged fresh snapshot are required");
      state.rejected ??= [];
      state.rejected.push({ action: pending.action, cycle: pending.cycle, lease: hash(lease.token), proof: input.proof });
      state.pending = null;
      save(stateFile, state);
      return { status: "REJECTED", action: pending.action };
    }
    const { reference } = input;
    if (pending.kind === "slack-verdict" || pending.kind === "slack-reply") {
      const previous = new Set(pending.prior.map(({ ts }) => ts));
      const added = snap.messages.filter(({ ts }) => !previous.has(ts));
      requireThat(typeof reference === "string" && tsFormat.test(reference) && added.length === 1
        && added[0].ts === reference && added[0].user === pending.identity
        && typeof pending.expected?.bodyDigest === "string" && added[0].bodyDigest === pending.expected.bodyDigest
        && equal(snap.messages.filter(({ ts }) => previous.has(ts)), pending.prior)
        && (pending.kind === "slack-verdict" ? snap.lastVerdict?.ts === reference && snap.lastVerdict.type === pending.expected.type
          : snap.lastVerdict?.ts !== reference),
      "Pending Slack operation is still ambiguous. Do not resend");
    } else {
      requireThat(pending.digest === snap.digest, "Thread changed while the operation was pending. Review manually");
      requireThat(pending.kind === "external" ? safeHttps(reference) : ["done", "blocked", "not-reproduced"].includes(reference),
        "A verified operation reference is required");
    }
    state.completed.push({ action: pending.action, kind: pending.kind, cycle: pending.cycle, reference });
    state.pending = null;
    save(stateFile, state);
    save(leaseFile, { ...lease, cycle: pending.kind === "slack-verdict" ? reference : lease.cycle, digest: snap.digest });
    return { status: "CONFIRMED", reference };
  }
  throw new Error("Unknown journal command");
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    const dir = process.env.PSTACK_BENNY_STATE_DIR || join(process.env.XDG_STATE_HOME || join(homedir(), ".local", "state"), "pstack-devin", "benny");
    const input = JSON.parse(readFileSync(0, "utf8"));
    console.log(JSON.stringify(journal(dir, process.argv[2], input)));
  } catch (error) {
    console.error(error instanceof SyntaxError ? "Invalid JSON input" : error.message);
    process.exitCode = 1;
  }
}
