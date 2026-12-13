import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repository = "ktctakigawa/pstack-devin";
const manifestPath = ".devin-plugin/plugin.json";
const root = fileURLToPath(new URL("../", import.meta.url));
const paths = ["skills/", "agents/", "rules/", "hooks/", ".devin-plugin/", "automations/benny/", "docs/guide/", "docs/harness/"];
const exact = [manifestPath, "docs/other-devin-workflows.md", "LICENSE", "README.md", "UPSTREAM",
  ".mcp.json", "mcp.json", "hooks.json", "AGENTS.md"];
const included = (path) => exact.includes(path) || paths.some((prefix) => path.startsWith(prefix));

function git(cwd, args) {
  try {
    return execFileSync("git", args, { cwd, maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] });
  } catch {
    throw new Error("Could not read the requested release from local Git");
  }
}

export function distribution(cwd, sha) {
  if (!/^[a-f0-9]{40}$/.test(sha) || git(cwd, ["cat-file", "-t", sha]).toString().trim() !== "commit") {
    throw new Error("A full 40-character local distribution commit is required");
  }
  const tracked = git(cwd, ["ls-tree", "-r", "-z", sha]).toString().split("\0").filter(Boolean);
  const files = new Map();
  for (const entry of tracked) {
    const match = /^(\d+) (\w+) ([a-f0-9]{40})\t([^\0]+)$/.exec(entry);
    if (!match) throw new Error("Could not read a release tree entry");
    const [, mode, type, oid, path] = match;
    if (!included(path)) continue;
    if (type !== "blob" || !["100644", "100755"].includes(mode)) throw new Error("Release contains a non-regular runtime file");
    files.set(path, { oid, executable: mode === "100755" });
  }
  const manifest = files.get(manifestPath);
  if (!manifest || !files.has("UPSTREAM") || !files.has("skills/poteto-mode/SKILL.md") || !files.has("docs/harness/devin.md")) {
    throw new Error("Commit is not a pstack-devin distribution. Use the distribution commit, not the UPSTREAM mirror");
  }
  let config;
  try {
    config = JSON.parse(git(cwd, ["cat-file", "blob", manifest.oid]));
  } catch {
    throw new Error("Distribution has an invalid manifest");
  }
  if (config.name !== "pstack" || config.repository !== "https://github.com/" + repository
    || JSON.stringify(config.platforms) !== '["local"]') throw new Error("Commit is not the Local pstack-devin distribution");
  return files;
}

export function prepareRelease(cwd, good, candidate, output) {
  distribution(cwd, good);
  distribution(cwd, candidate);
  if (good === candidate) throw new Error("Choose different verified and candidate distribution commits");
  mkdirSync(output, { mode: 0o700 });
  for (const [phase, sha] of [["update", candidate], ["rollback", good]]) {
    const config = join(output, phase, ".devin", "config.json");
    mkdirSync(dirname(config), { recursive: true, mode: 0o700 });
    const requiredPlugins = [{ source: "github", repo: repository, sha }];
    writeFileSync(config, JSON.stringify({ requiredPlugins }, null, 2) + "\n", { mode: 0o600, flag: "wx" });
  }
  return { candidate, good };
}

export function verifyRelease(cwd, sha, installed) {
  const expected = distribution(cwd, sha);
  const resolved = realpathSync(installed);
  const problems = [];
  for (const [path, { oid, executable }] of expected) {
    const absolute = join(resolved, path);
    try {
      const stat = lstatSync(absolute);
      if (!stat.isFile() || realpathSync(absolute) !== absolute
        || Boolean(stat.mode & 0o111) !== executable) {
        problems.push(path);
        continue;
      }
      const bytes = readFileSync(absolute);
      const hash = createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
      if (hash !== oid) problems.push(path);
    } catch {
      problems.push(path);
    }
  }
  function checkUnexpected(dir) {
    let entries;
    try {
      const absolute = resolve(resolved, dir);
      if (!lstatSync(absolute).isDirectory() || realpathSync(absolute) !== absolute
        || ![...expected.keys()].some((path) => path.startsWith(dir))) {
        problems.push(dir);
        return;
      }
      entries = readdirSync(absolute, { withFileTypes: true });
    } catch (error) {
      if (error.code !== "ENOENT") problems.push(dir);
      return;
    }
    for (const entry of entries) {
      const path = dir + entry.name;
      if (entry.isDirectory()) {
        if (![...expected.keys()].some((entryPath) => entryPath.startsWith(path + "/"))) problems.push(path + "/");
        else checkUnexpected(path + "/");
      }
      else if (!expected.has(path)) problems.push(path);
    }
  }
  for (const dir of paths) checkUnexpected(dir);
  for (const path of exact) {
    if (expected.has(path)) continue;
    try {
      lstatSync(join(resolved, path));
      problems.push(path);
    } catch (error) {
      if (error.code !== "ENOENT") problems.push(path);
    }
  }
  return { sha, installed: resolved, checked: expected.size, problems };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [operation, phaseOrGood, commit, path, ...extra] = process.argv.slice(2);
  try {
    if (!path || extra.length || !["prepare", "verify"].includes(operation)) {
      throw new Error("Usage: devin-release.mjs prepare GOOD_SHA CANDIDATE_SHA NEW_DIR | verify update|rollback SHA INSTALLED_ROOT");
    }
    if (operation === "prepare") {
      console.log(JSON.stringify(prepareRelease(root, phaseOrGood, commit, resolve(path)), null, 2));
    } else {
      if (!["update", "rollback"].includes(phaseOrGood)) throw new Error("Use update or rollback as the verification phase");
      const result = verifyRelease(root, commit, resolve(path));
      const status = result.problems.length ? "FAILED" : "VERIFIED";
      console.log(JSON.stringify({ phase: phaseOrGood, status, ...result }, null, 2));
      process.exitCode = result.problems.length ? 1 : 0;
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
