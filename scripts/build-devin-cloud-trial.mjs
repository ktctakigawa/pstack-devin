import { lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const safeSkills = ["bro", "principle-boundary-discipline", "principle-test-behavior-not-implementation"];
const manifestPath = ".devin-plugin/plugin.json";
const files = [
  manifestPath,
  "LICENSE",
  "docs/cloud-trial.md",
  "docs/briefs/cloud-review.md",
  "skills/cloud-trial/SKILL.md",
  ...safeSkills.map((name) => "skills/" + name + "/SKILL.md"),
];

function regular(source, path) {
  const file = join(source, path);
  if (!lstatSync(file).isFile() || realpathSync(file) !== file) {
    throw new Error("Expected a regular source file: " + path);
  }
  return readFileSync(file);
}

function parseManifest(bytes) {
  try {
    return JSON.parse(bytes);
  } catch {
    throw new Error("Cloud trial manifest is not valid JSON");
  }
}

export function validateCloudTrial(directory, repository = root) {
  const output = realpathSync(directory);
  function walk(dir = "") {
    return readdirSync(join(output, dir), { withFileTypes: true }).flatMap((entry) => {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) return [...walk(path), path + "/"];
      if (!entry.isFile()) throw new Error("Cloud trial has a non-regular file: " + path);
      return [path];
    });
  }
  const inventory = walk().sort();
  const allowed = new Set(files);
  for (const file of files) {
    for (const part of file.split("/").slice(0, -1).keys()) allowed.add(file.split("/").slice(0, part + 1).join("/") + "/");
  }
  if (!files.every((path) => inventory.includes(path)) || !inventory.every((path) => allowed.has(path))) {
    throw new Error("Cloud trial has an unexpected or missing file");
  }
  const manifest = parseManifest(regular(output, manifestPath));
  if (manifest.name !== "pstack-cloud-trial" || JSON.stringify(manifest.platforms) !== '["cloud"]'
    || !Object.keys(manifest).every((key) => ["name", "version", "description", "license", "platforms"].includes(key))) {
    throw new Error("Cloud trial manifest has an unexpected platform or capability");
  }
  for (const path of files.filter((path) => path.startsWith("skills/"))) {
    const source = regular(output, path).toString("utf8");
    const header = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(source)?.[1];
    if (!header || !/^disable-model-invocation: true$/m.test(header)
      || !header.split(/\r?\n/).every((line) => /^(?:name|description|disable-model-invocation):/.test(line))) {
      throw new Error("Cloud skills must be user-invoked and use only descriptive frontmatter");
    }
  }
  for (const [path, source] of trialBundle(repository)) {
    const expected = typeof source === "string" ? Buffer.from(source) : source;
    if (!regular(output, path).equals(expected)) throw new Error("Cloud trial content differs: " + path);
  }
  return { status: "LOCAL_PACKAGE_VERIFIED", files: files.length, cloudRuntime: "UNVERIFIED" };
}

const trialSkill = `---
name: cloud-trial
description: Run the user-invoked pstack Cloud compatibility trial on a disposable workspace.
disable-model-invocation: true
---

# pstack Cloud trial

Read [Cloud trial](../../docs/cloud-trial.md) first. Perform only the checks requested for this trial. Use an isolated workspace and synthetic files. Report observed behavior, unsupported capabilities and the evidence for each result.
`;

const brief = `# Cloud review brief

Use this text only when an available Cloud delegation tool accepts a read-only brief. Inspect the named synthetic file, explain its observable behavior and return the path and finding. Keep files and external services unchanged. The parent checks the child result against the source.
`;

const guide = `# pstack Cloud trial

This trial package supports a small set of user-invoked pstack skills. Start in a disposable workspace with synthetic files and existing authorized access. Confirm that this is a Cloud session and record the source revision before testing.

1. Confirm the session can open a synthetic source file and report its path. Check that the trial skill and portable principles appear in the supported skill discovery interface and require user invocation.
2. Read the portable skill files directly from this package when a workflow needs a principle. If the installed path or requested skill is unavailable, record the missing capability.
3. Inspect the tools actually available in this Cloud session before delegating. Use a documented read-only delegation path only if the session can enforce read-only scope and retrieve the result. Give it [the review brief](briefs/cloud-review.md) as plain text. Record the child identifier, result retrieval, and observed tool use separately. If either delegation or retrieval is unavailable, do the inspection in the parent and report the delegation check as unverified. Custom Local profiles and model settings are outside this trial.
4. Create a small synthetic artifact in the disposable workspace only when the user requested the artifact check. Confirm that the platform exposes it and that its bytes match the fixture. Report availability and the observable result.
5. Test history only when the Cloud host exposes a history or export capability scoped to the disposable workspace. Record the source and scope, or report the check as unverified.
6. Try the unavailable-tool fallback with an omitted optional tool and confirm that the session continues with the read-only inspection. Report the exact missing capability.

Benny, Local configuration writes, hooks, automatic external writes and Cursor automations are disabled for this trial. Keep Slack, trackers and remote repositories unchanged. Report the checks individually as observed, unavailable, or unverified. Passing the local package validation leaves actual Cloud behavior unverified.
`;

function trialBundle(repository) {
  repository = realpathSync(repository);
  const local = parseManifest(regular(repository, manifestPath));
  if (local.name !== "pstack" || JSON.stringify(local.platforms) !== '["local"]') throw new Error("Expected the Local distribution");
  const manifest = { name: "pstack-cloud-trial", version: local.version + "-trial",
    description: "Opt-in pstack compatibility trial for Devin Cloud.", license: local.license, platforms: ["cloud"] };
  const bundle = new Map([
    [manifestPath, JSON.stringify(manifest, null, 2) + "\n"],
    ["LICENSE", regular(repository, "LICENSE")],
    ["docs/cloud-trial.md", guide],
    ["docs/briefs/cloud-review.md", brief],
    ["skills/cloud-trial/SKILL.md", trialSkill],
  ]);
  for (const name of safeSkills) {
    const path = "skills/" + name + "/SKILL.md";
    const source = regular(repository, path).toString("utf8");
    const localNotice = /^In Devin, read \[the Devin adapter\]\(\.\.\/\.\.\/docs\/harness\/devin\.md\).*$/m;
    if (!localNotice.test(source)) throw new Error("Review the updated source skill before including it: " + name);
    const portable = source.replace(localNotice, "Read [Cloud trial](../../docs/cloud-trial.md) for this session's tool and fallback rules.");
    bundle.set(path, portable);
  }
  return bundle;
}

export function buildCloudTrial(repository, output) {
  const bundle = trialBundle(repository);
  mkdirSync(output, { mode: 0o700 });
  for (const [path, source] of bundle) {
    const file = join(output, path);
    mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
    writeFileSync(file, source, { flag: "wx", mode: 0o600 });
  }
  return validateCloudTrial(output, repository);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const args = process.argv.slice(2);
    if (!(args.length === 1 && args[0] !== "--check") && !(args.length === 2 && args[0] === "--check")) {
      throw new Error("Usage: build-devin-cloud-trial.mjs [--check] DIRECTORY");
    }
    const result = args[0] === "--check" ? validateCloudTrial(resolve(args[1])) : buildCloudTrial(root, resolve(args[0]));
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
