#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, posix, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SKILLS_DIR = "skills";
const AGENTS_DIR = "agents";
const GUIDE_DIR = "docs/guide";
const BENNY_DIR = "automations/benny";
// Skills written for Devin. The generator copies them into `skills/`.
const DEVIN_SKILLS_DIR = "devin/skills";
const ADAPTER = "docs/harness/devin.md";
const BENNY_ADAPTER = "docs/harness/devin-benny.md";
const WORKFLOWS = "docs/other-devin-workflows.md";
const MANIFEST = ".devin-plugin/plugin.json";
const PIN = "UPSTREAM";
// Repo-owned files that generated links may keep pointing at.
const PRESENT = ["README.md", "LICENSE", ADAPTER, BENNY_ADAPTER, WORKFLOWS];
const OWNED = [SKILLS_DIR, AGENTS_DIR, GUIDE_DIR, BENNY_DIR, MANIFEST, PIN];
const COMMAND = "node scripts/generate-devin-tree.mjs";
const GITHUB = "https://github.com/cursor/plugins";
const LINK = /\]\(([^)\s]+)\)/g;

const TERMS = [
  { key: "`Task`", re: /`Task`|\bTask (tool|subagent|call)/ },
  { key: "`AskQuestion`", re: /AskQuestion/ },
  { key: "todolist", re: /\btodo ?list\b/i },
  { key: "generalPurpose", re: /generalPurpose/ },
  { key: "poteto-agent", re: /poteto-agent/ },
  { key: "comment-sicko", re: /comment-sicko/ },
  { key: "`readonly: true`", re: /readonly: (true|false)|readonly\/Ask/ },
  { key: "`environment: \"cloud\"`", re: /environment: "(cloud|local)"/ },
  { key: "cloud_base_branch", re: /cloud_base_branch/ },
  { key: "`run_in_background: true`", re: /run_in_background/ },
  { key: "`resume`", re: /`resume`/ },
  { key: "`file_attachments`", re: /file_attachments/ },
  { key: "claude-", re: /\bclaude-[a-z]+-\d/ },
  { key: "grok-", re: /\bgrok-\d/ },
  { key: "gpt-", re: /\bgpt-\d/ },
  { key: "gemini-", re: /\bgemini-\d/ },
  { key: "inherit-parent", re: /inherit-parent/ },
  { key: "pstack-models.mdc", re: /pstack-models\.mdc/ },
  { key: ".cursor/skills/", re: /\.cursor\/skills/ },
  { key: "~/.cursor/plugins/", re: /\.cursor\/plugins|\.cursor-plugin/ },
  { key: ".cursor/rules/", re: /\.cursor\/rules|always-applied rule/ },
  { key: "agent-transcripts", re: /agent-transcripts|\.cursor\/projects/ },
  { key: "Cursor-only features", re: /Bugbot|Cursor [Aa]utomation|cursor\.(sh|com)\/automations|[Cc]loud [Aa]gent|built-in PR tool/ },
  { key: "`/loop`", re: /\/loop\b/ },
  { key: "Custom Mode", re: /Custom Mode/ },
  { key: "cursor-team-kit", re: /cursor-team-kit|control-ui|control-cli|\bdeslop\b/ },
  { key: "`/create-skill`", re: /\/create-skill\b/ },
];
const ROUTE_KEY = "Run another pstack skill";
// Devin acts on these SKILL.md frontmatter keys, so an upstream skill that sets one would change how Devin runs it.
const LIVE_KEYS = ["model", "subagent", "agent", "allowed-tools", "permissions", "triggers"];
const FRONTMATTER = /^---\n([\s\S]*?)\n---\n/;
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    if (name === ".DS_Store" || name === "node_modules") return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

function file(path) {
  return { bytes: readFileSync(path), executable: (statSync(path).mode & 0o111) !== 0 };
}

function git(...args) {
  return execFileSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).trim();
}

function prependInstructions(text, instructions) {
  return text.replace(/^(?:---\n[\s\S]*?\n---\n)?(?:\n*# [^\n]+\n)?\n*/, (prefix) =>
    `${prefix.trimEnd()}${prefix ? "\n\n" : ""}${instructions}\n\n`);
}

const args = process.argv.slice(2);
const check = args.includes("--check");
const refIndex = args.indexOf("--ref");
const ref = refIndex === -1 ? "origin/cursor" : args[refIndex + 1];
if (refIndex !== -1 && ref === undefined) {
  console.error("FAIL --ref needs a git ref");
  process.exit(1);
}

let sha;
if (check) {
  const pin = join(ROOT, PIN);
  if (!existsSync(pin)) {
    console.error(`FAIL ${PIN} is missing. Run \`${COMMAND}\` and commit the result.`);
    process.exit(1);
  }
  sha = readFileSync(pin, "utf8").trim();
} else {
  sha = git("rev-parse", ref);
}
try {
  git("cat-file", "-e", `${sha}^{commit}`);
} catch {
  console.error(`FAIL cannot read ${PIN} sha ${JSON.stringify(sha)} from git`);
  process.exit(1);
}

const tmp = mkdtempSync(join(tmpdir(), "pstack-devin-"));
try {
  const archive = join(tmp, "tree.tar");
  execFileSync("git", ["archive", "-o", archive, sha], { cwd: ROOT });
  const pstack = join(tmp, "tree");
  mkdirSync(pstack);
  execFileSync("tar", ["-xf", archive, "-C", pstack]);

  const skills = readdirSync(join(pstack, SKILLS_DIR)).filter((name) => existsSync(join(pstack, SKILLS_DIR, name, "SKILL.md")));

  function findCursorNames(skill) {
    const dir = join(pstack, SKILLS_DIR, skill);
    const others = skills.filter((name) => name !== skill).join("|");
    const route = new RegExp(`the \\*\\*(?<bold>${others})\\*\\* skill|\`/(?<command>${others})\``, "g");
    const linksToSkill = (line, name) => line.includes(`(../${name}/`);
    const namesBareSkill = (line) =>
      [...line.matchAll(route)].some(({ groups }) => !linksToSkill(line, groups.bold ?? groups.command));
    const usesCursorNames = new Set();
    for (const path of walk(dir).filter((path) => path.endsWith(".md"))) {
      const text = readFileSync(path, "utf8");
      for (const term of TERMS) if (term.re.test(text)) usesCursorNames.add(term.key);
      if (text.split("\n").some(namesBareSkill)) usesCursorNames.add(ROUTE_KEY);
    }
    return usesCursorNames;
  }

  const problems = [];
  const users = new Map();
  for (const skill of skills) {
    const usesCursorNames = findCursorNames(skill);
    for (const key of usesCursorNames) users.set(key, [...(users.get(key) ?? []), skill]);
    // Devin runs a skill by its folder name and lists it by its frontmatter `name`, so the two must match. The Agent Skills spec limits both to SKILL_NAME.
    const text = readFileSync(join(pstack, SKILLS_DIR, skill, "SKILL.md"), "utf8");
    if (usesCursorNames.size > 0 && !/^# /m.test(text)) problems.push(`skills/${skill}/SKILL.md uses Cursor names but has no H1`);
    const frontmatter = text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
    for (const key of LIVE_KEYS) {
      if (new RegExp(`^${key}:`, "m").test(frontmatter)) problems.push(`skills/${skill}/SKILL.md sets frontmatter \`${key}\`, which changes how Devin runs the skill`);
    }
    const name = frontmatter.match(/^name:(.*)$/m)?.[1].trim().replace(/^(["'])(.*)\1$/, "$2");
    if (name !== skill) problems.push(`skills/${skill}/SKILL.md has name ${JSON.stringify(name ?? "")}, not its folder name ${skill}`);
    if (!SKILL_NAME.test(skill) || skill.length > 64) problems.push(`skills/${skill} is not lowercase words joined by hyphens, at most 64 characters`);
  }
  const adapter = readFileSync(join(ROOT, ADAPTER), "utf8");
  for (const [key, using] of users) {
    if (!adapter.includes(key)) problems.push(`Devin adapter has no row for ${key}, used by ${using.join(", ")}`);
  }
  const devinSkills = existsSync(join(ROOT, DEVIN_SKILLS_DIR)) ? readdirSync(join(ROOT, DEVIN_SKILLS_DIR)).filter((name) => existsSync(join(ROOT, DEVIN_SKILLS_DIR, name, "SKILL.md"))) : [];
  for (const skill of devinSkills) {
    if (skills.includes(skill)) problems.push(`${DEVIN_SKILLS_DIR}/${skill} has the name of an upstream skill`);
    const name = readFileSync(join(ROOT, DEVIN_SKILLS_DIR, skill, "SKILL.md"), "utf8").match(/^---\n[\s\S]*?^name:(.*)$/m)?.[1].trim();
    if (name !== skill) problems.push(`${DEVIN_SKILLS_DIR}/${skill}/SKILL.md has name ${JSON.stringify(name ?? "")}, not its folder name ${skill}`);
  }
  // Benny's entry files are not slash skills, so each needs a title for the line that sends Devin to the Benny adapter.
  const bennyEntries = walk(join(pstack, BENNY_DIR))
    .map((path) => relative(pstack, path))
    .filter((path) => path.endsWith("/SKILL.md") || path === `${BENNY_DIR}/FOR_AGENTS.md`);
  for (const path of bennyEntries) {
    if (!/^# /m.test(readFileSync(join(pstack, path), "utf8"))) problems.push(`${path} has no H1 for the Benny adapter line`);
  }
  for (const problem of problems) console.log(`FAIL ${problem}`);
  if (problems.length > 0) process.exit(1);

  // The upstream-relative path that a relative link in `from` points at, if that path exists upstream.
  function resolve(from, href) {
    const target = href.replace(/[#?].*/, "");
    if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target)) return undefined;
    const path = posix.join(posix.dirname(from), target).replace(/\/$/, "");
    return existsSync(join(pstack, path)) ? path : undefined;
  }

  function has(files, path) {
    return files.has(path) || [...files.keys()].some((key) => key.startsWith(`${path}/`));
  }

  function render() {
    const copies = [
      ...walk(join(pstack, SKILLS_DIR)),
      ...walk(join(pstack, AGENTS_DIR)),
      ...walk(join(pstack, GUIDE_DIR)),
      ...walk(join(pstack, BENNY_DIR)),
    ];
    const files = new Map(copies.map((path) => [relative(pstack, path), file(path)]));
    for (const skill of devinSkills) {
      const dir = join(ROOT, DEVIN_SKILLS_DIR, skill);
      for (const path of walk(dir)) files.set(posix.join(SKILLS_DIR, skill, relative(dir, path)), file(path));
    }
    for (const path of bennyEntries) {
      const up = "../".repeat(path.split("/").length - 1);
      const bennyLine =
        `In Devin, read [the Devin adapter](${up}${ADAPTER}) and [Benny in Devin](${up}${BENNY_ADAPTER}) before you follow this file. ` +
        "They map its Cursor Automation steps to a Devin session.";
      const text = files.get(path).bytes.toString("utf8");
      files.get(path).bytes = Buffer.from(text.replace(/^(# .*)\n+/m, `$1\n\n${bennyLine}\n\n`));
    }
    const line =
      `In Devin, read [the Devin adapter](../../${ADAPTER}) once per session before you follow this skill. ` +
      "It maps the Cursor names in pstack skills to Devin.";
    const history = `[workspace history](../../${WORKFLOWS}#history)`;
    const workflowNotes = new Map([
      ["setup-pstack", `For Devin role settings, follow [Setup](../../${WORKFLOWS}#setup).`],
      ["poteto-mode", `When a playbook needs session evidence or pull request monitoring, use ${history} or [PR monitoring](../../${WORKFLOWS}#pr-monitoring). Pass the relevant section to the worker doing that step.`],
      ...["recall", "automate-me", "reflect", "no-prose", "show-me-your-work"].map(skill =>
        [skill, `When reading a session transcript, use ${history}.`]),
    ]);
    for (const skill of skills) {
      const path = `skills/${skill}/SKILL.md`;
      const text = files.get(path).bytes.toString("utf8");
      const note = skill === "poteto-help"
        ? "For Benny help, read [Benny in Devin](../../docs/harness/devin-benny.md) and cite [its public copy in the Devin port](https://github.com/ktctakigawa/pstack-devin/blob/main/docs/harness/devin-benny.md). " +
          "Offer `/pstack:benny` or an explicit request such as \"run benny\". Follow the Benny entry skill only when the user asks to run it."
        : workflowNotes.get(skill);
      files.get(path).bytes = Buffer.from(prependInstructions(text, note ? `${line}\n\n${note}` : line));
    }
    for (const [path, entry] of files) {
      if (!path.startsWith(`${AGENTS_DIR}/`) || !path.endsWith(".md")) continue;
      let text = entry.bytes.toString("utf8").replace(FRONTMATTER, (_block, fields) =>
        `---\n${fields.replace(/^(model|is_background):.*(?:\n|$)/gm, "").trimEnd()}\n---\n`);
      if (path === `${AGENTS_DIR}/poteto-agent.md`) {
        const cursorReadOrder = /Reads the `poteto-mode` skill's `SKILL\.md` in full before any work, including its inline Principles index\. Substituting `generalPurpose` skips that read and drifts\./;
        const cursorLookup = /Use the absolute path your parent gave you\. With no path, [^\n]+?(?= Navigate to a leaf)/;
        text = text
          .replace(cursorReadOrder, "Reads the Devin adapter first, then the `poteto-mode` skill's `SKILL.md` in full, including its inline Principles index.")
          .replace(cursorLookup, "Use the absolute skill path your parent gave you or open `skills/poteto-mode/SKILL.md` from that pstack root.");
      }
      const agentLine =
        `Before doing the task, read [the Devin adapter](../${ADAPTER}). Start from the absolute adapter or agent file path in your brief, or use this profile's source path if Devin shows it. ` +
        "If neither is available, use the source path of an installed `pstack:` skill from Devin's catalog or its `base_dir` from `devin skills list --trigger user --json` to locate the pstack root. " +
        "If you cannot locate the adapter, report the missing path to the parent or user. After reading it, follow its skill routing table and open any referenced `SKILL.md` directly.";
      entry.bytes = Buffer.from(prependInstructions(text, agentLine));
    }
    const plugin = JSON.parse(readFileSync(join(pstack, "plugin.json"), "utf8"));
    const manifest = {
      name: "pstack",
      version: `${plugin.version}-devin`,
      description: "pstack workflows for Devin Local, generated from Cursor's pstack with a Devin adapter.",
      license: plugin.license,
      homepage: "https://github.com/ktctakigawa/pstack-devin",
      repository: "https://github.com/ktctakigawa/pstack-devin",
      platforms: ["local"],
    };
    files.set(MANIFEST, { bytes: Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`), executable: false });
    files.set(PIN, { bytes: Buffer.from(`${sha}\n`), executable: false });
    // Links may also stay relative to repo-owned files that exist on disk.
    for (const path of PRESENT) if (existsSync(join(ROOT, path))) files.set(path, { repoOwned: true });
    for (const [path, entry] of files) {
      if (entry.repoOwned || !path.endsWith(".md")) continue;
      const text = entry.bytes.toString("utf8").replace(LINK, (link, href) => {
        const target = resolve(path, href);
        if (!target || target.split("/")[0] === ".." || has(files, target)) return link;
        const kind = statSync(join(pstack, target)).isDirectory() ? "tree" : "blob";
        return `](${GITHUB}/${kind}/main/pstack/${target}${href.slice(href.search(/[#?]|$/))})`;
      });
      entry.bytes = Buffer.from(text);
    }
    for (const path of PRESENT) files.delete(path);
    return files;
  }

  // A relative link that works from the upstream tree has to work inside this tree too.
  // Links to upstream files that the tree leaves out already point at GitHub, so a failure here is a link that leaves the upstream root.
  const files = render();
  const dangling = [];
  for (const [path, entry] of files) {
    if (!path.endsWith(".md")) continue;
    for (const [, href] of entry.bytes.toString("utf8").matchAll(LINK)) {
      const target = resolve(path, href);
      if (target && !has(files, target) && !(PRESENT.includes(target) && existsSync(join(ROOT, target)))) {
        dangling.push(`${path} links to ${href}, which is not in the tree`);
      }
    }
  }
  for (const link of dangling) console.log(`FAIL ${link}`);
  if (dangling.length > 0) process.exit(1);

  if (check) {
    const onDisk = new Map();
    for (const dir of [SKILLS_DIR, AGENTS_DIR, GUIDE_DIR, BENNY_DIR]) {
      const abs = join(ROOT, dir);
      if (existsSync(abs)) for (const path of walk(abs)) onDisk.set(relative(ROOT, path), file(path));
    }
    for (const path of [MANIFEST, PIN]) {
      const abs = join(ROOT, path);
      if (existsSync(abs)) onDisk.set(path, file(abs));
    }
    const drifted = [...new Set([...files.keys(), ...onDisk.keys()])].sort().filter((path) => {
      const [want, have] = [files.get(path), onDisk.get(path)];
      return !want || !have || !want.bytes.equals(have.bytes) || want.executable !== have.executable;
    });
    for (const path of drifted.slice(0, 20)) console.log(path);
    if (drifted.length > 0) {
      console.log(`the generated tree is out of date. Run \`${COMMAND}\` and commit the result.`);
      process.exit(1);
    }
    console.log("tree is up to date.");
  } else {
    for (const path of OWNED) {
      const abs = join(ROOT, path);
      if (path === MANIFEST || path === PIN) rmSync(abs, { force: true });
      else rmSync(abs, { recursive: true, force: true });
    }
    for (const [path, { bytes, executable }] of files) {
      mkdirSync(dirname(join(ROOT, path)), { recursive: true });
      writeFileSync(join(ROOT, path), bytes);
      chmodSync(join(ROOT, path), executable ? 0o755 : 0o644);
    }
    console.log(`${skills.length + devinSkills.length} skills, ${skills.length} upstream skills with the adapter line, upstream ${sha.slice(0, 7)}`);
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
