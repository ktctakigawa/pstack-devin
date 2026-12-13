import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { FRONTMATTER } from "./adapter-check.mjs";

const expectedDefault = fileURLToPath(new URL("../", import.meta.url));
const companionPaths = [
  ".devin-plugin/plugin.json", "docs/harness/devin.md", "docs/harness/devin-benny.md",
  "agents/poteto-agent.md", "agents/comment-sicko.md",
];
const optionalCompanionPaths = [
  "docs/other-devin-workflows.md", "skills/benny/journal.mjs",
];

function expectedLists(root) {
  const user = readdirSync(join(root, "skills"))
    .filter((name) => existsSync(join(root, "skills", name, "SKILL.md")));
  const model = user.filter((name) => {
    const source = readFileSync(join(root, "skills", name, "SKILL.md"), "utf8");
    const frontmatter = source.match(FRONTMATTER)?.[1] ?? "";
    return !/^disable-model-invocation:\s*true\s*$/m.test(frontmatter);
  });
  return { user, model };
}

function isPstack(entry, requestedRoot) {
  if (entry.name.startsWith("pstack:")) return true;
  if (!entry.name.includes(":") || typeof entry.base_dir !== "string" || !isAbsolute(entry.base_dir)) return false;
  try {
    const source = dirname(dirname(realpathSync(entry.base_dir)));
    if (source === requestedRoot) return true;
    return JSON.parse(readFileSync(join(source, ".devin-plugin/plugin.json"), "utf8")).name === "pstack";
  } catch {
    return false;
  }
}

export function checkInstall(lists, { expected = expectedDefault, root, absent = false } = {}) {
  const problems = [];
  const roots = new Set();
  const counts = {};
  const commands = {};
  const requestedRoot = root && realpathSync(root);
  const expectedNames = absent ? { user: [], model: [] } : expectedLists(expected);
  for (const trigger of ["user", "model"]) {
    if (!Array.isArray(lists[trigger]) || lists[trigger].some((entry) => typeof entry?.name !== "string")) {
      throw new Error("Expected Devin's JSON skill array for " + trigger);
    }
    const entries = lists[trigger].filter((entry) => isPstack(entry, requestedRoot));
    commands[trigger] = entries.map(({ name }) => "/" + name).sort();
    counts[trigger] = entries.length;
    const seen = new Set();
    for (const entry of entries) {
      const skill = entry.name.slice(entry.name.lastIndexOf(":") + 1);
      if (seen.has(skill)) problems.push(trigger + " duplicate " + entry.name);
      seen.add(skill);
      if (!expectedNames[trigger].includes(skill)) {
        problems.push(trigger + " unexpected " + entry.name);
        continue;
      }
      const triggers = expectedNames.model.includes(skill) ? ["model", "user"] : ["user"];
      if (!Array.isArray(entry.triggers) || [...entry.triggers].sort().join(",") !== triggers.join(",")) {
        problems.push("Unexpected activation for " + entry.name);
      }
      if (entry.warnings?.length || entry.errors?.length) problems.push("Devin reported diagnostics for " + entry.name);
      try {
        if (!isAbsolute(entry.base_dir)) throw new Error("Missing absolute source path");
        const base = realpathSync(entry.base_dir);
        const sourceRoot = dirname(dirname(base));
        roots.add(sourceRoot);
        if (base !== join(sourceRoot, "skills", skill)) throw new Error("Unexpected source layout");
        const file = join(base, "SKILL.md");
        if (realpathSync(file) !== file || !readFileSync(file).equals(readFileSync(join(expected, "skills", skill, "SKILL.md")))) {
          throw new Error("Resolved SKILL.md differs");
        }
      } catch (error) {
        problems.push(entry.name + " cannot be verified: " + error.message);
      }
    }
    for (const name of expectedNames[trigger]) {
      if (!seen.has(name)) problems.push(trigger + " missing pstack:" + name);
    }
  }
  if (!absent && roots.size !== 1) problems.push("Expected one installed source root, found " + roots.size);
  for (const source of roots) {
    if (requestedRoot && source !== requestedRoot) problems.push("Unexpected installed source root: " + source);
    for (const path of [...companionPaths, ...optionalCompanionPaths]) {
      const file = join(source, path);
      const wanted = join(expected, path);
      if (optionalCompanionPaths.includes(path) && !existsSync(file) && !existsSync(wanted)) continue;
      if (!existsSync(file) || !existsSync(wanted) || realpathSync(file) !== file || !readFileSync(file).equals(readFileSync(wanted))) {
        problems.push("Installed source differs for " + path);
      }
    }
  }
  return { counts, commands, roots: [...roots], problems };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const { values } = parseArgs({ options: {
      expected: { type: "string" }, root: { type: "string" }, absent: { type: "boolean" },
      devin: { type: "string", default: "devin" },
      "user-list": { type: "string" }, "model-list": { type: "string" },
    } });
    const lists = {};
    if (Boolean(values["user-list"]) !== Boolean(values["model-list"])) {
      throw new Error("Pass both --user-list and --model-list for offline verification");
    }
    for (const trigger of ["user", "model"]) {
      const file = values[trigger + "-list"];
      let source;
      try {
        source = file ? readFileSync(file, "utf8") : execFileSync(values.devin,
          ["skills", "list", "--trigger", trigger, "--json", "--process-model", "in-process"],
          { encoding: "utf8", maxBuffer: 16 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] });
      } catch {
        throw new Error("Could not obtain the " + trigger + " skill list");
      }
      try {
        lists[trigger] = JSON.parse(source);
      } catch {
        throw new Error("Could not read valid JSON for the " + trigger + " skill list");
      }
    }
    const result = checkInstall(lists, {
      expected: values.expected && resolve(values.expected), root: values.root && resolve(values.root), absent: values.absent,
    });
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.problems.length ? 1 : 0;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
