import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { FRONTMATTER, TERMS, activeFrontmatterKeys, mappingProblems, needsFrontmatterReview } from "./adapter-check.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));

function git(cwd, ...args) {
  return execFileSync("git", ["--no-pager", "--literal-pathspecs", ...args], {
    cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 32 * 1024 * 1024,
  });
}

function resolveCommit(cwd, ref) {
  return git(cwd, "rev-parse", "--verify", "--end-of-options", ref + "^{commit}").trim();
}

function fileChanges(cwd, base, head) {
  const records = git(cwd, "diff", "--no-ext-diff", "--no-textconv", "--name-status", "--find-renames", "-z", base, head, "--")
    .split("\0").slice(0, -1);
  const files = [];
  for (let i = 0; i < records.length;) {
    const status = records[i++];
    const path = records[i++];
    files.push(status.startsWith("R") ? { status, oldPath: path, path: records[i++] } : { status, path });
  }
  return files;
}

const candidatePatterns = [
  /\.cursor(?:[-/][\w.*/-]+)?/ig,
  /`\/[\w-]+(?:\s+[^`]+)?`/g,
  /`(?:[A-Z][a-zA-Z]+[A-Z][a-zA-Z]*|[a-z][a-z0-9]*_[a-z0-9_]+)(?::[^`]+)?`/g,
  /\b(?:claude|gemini|gpt|grok|cursor|codex)-[a-z\d]+(?:-[\w]+)*\b/ig,
];

export function scanPatch(patch) {
  const known = [];
  const candidates = [];
  const unclassified = [];
  let number;
  for (const line of patch.split("\n")) {
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line);
    if (hunk) {
      number = Number(hunk[1]);
      continue;
    }
    if (number === undefined || !/^[ +]/.test(line)) continue;
    const lineNumber = number++;
    if (line[0] !== "+" || !line.slice(1).trim()) continue;
    const content = line.slice(1);
    const terms = TERMS.filter(({ re }) => re.test(content)).map(({ key }) => key);
    if (terms.length) known.push({ line: lineNumber, terms });
    const unknown = [...new Set(candidatePatterns.flatMap((re) => content.match(re) ?? []))]
      .filter((value) => !TERMS.some(({ re }) => re.test(value)));
    if (unknown.length) candidates.push({ line: lineNumber, terms: unknown });
    if (!terms.length && !unknown.length) unclassified.push(lineNumber);
  }
  return { known, candidates, unclassified };
}

export function reviewUpstream(cwd, base, head, adapter = readFileSync(new URL("../docs/harness/devin.md", import.meta.url), "utf8")) {
  base = resolveCommit(cwd, base);
  head = resolveCommit(cwd, head);
  const problems = [];
  const users = new Map();
  const frontmatterToReview = [];
  const files = fileChanges(cwd, base, head).map((file) => {
    if (file.status !== "D" && /^skills\/[^/]+\/SKILL\.md$/.test(file.path)) {
      const contents = git(cwd, "cat-file", "blob", head + ":" + file.path);
      const frontmatter = contents.match(FRONTMATTER)?.[1];
      if ((frontmatter === undefined && /^---\s/.test(contents)) || needsFrontmatterReview(frontmatter ?? "")) {
        frontmatterToReview.push(file.path);
      }
      for (const key of activeFrontmatterKeys(frontmatter ?? "")) problems.push({ path: file.path, key });
    }
    const patch = git(cwd, "diff", "--no-ext-diff", "--no-textconv", "--unified=0", base, head,
      "--", ...[file.oldPath, file.path].filter(Boolean));
    const scan = scanPatch(patch);
    for (const key of new Set(scan.known.flatMap(({ terms }) => terms))) {
      users.set(key, [...(users.get(key) ?? []), file.path]);
    }
    return { ...file, ...scan };
  });
  for (const message of mappingProblems(adapter, users)) problems.push({ message });
  return { base, head, files, problems, frontmatterToReview };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const args = process.argv.slice(2);
    if (args.length !== 0 && args.length !== 2) throw new Error("Usage: node scripts/review-upstream.mjs [BASE HEAD]");
    const [base, head] = args.length ? args : [readFileSync(new URL("../UPSTREAM", import.meta.url), "utf8").trim(), "origin/cursor"];
    const result = reviewUpstream(root, base, head);
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.problems.length ? 1 : 0;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
