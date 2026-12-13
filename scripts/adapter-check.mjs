export const TERMS = [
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
export const ROUTE_KEY = "Run another pstack skill";
// Devin acts on these SKILL.md frontmatter keys, so an upstream skill that sets one would change how Devin runs it.
const LIVE_KEYS = ["model", "subagent", "agent", "allowed-tools", "permissions", "triggers"];
export const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/;

function topLevelLines(frontmatter) {
  const lines = frontmatter.split(/\r?\n/).filter((line) => line.trim() && !line.trimStart().startsWith("#"));
  const indent = Math.min(...lines.map((line) => line.length - line.trimStart().length));
  return lines.filter((line) => line.length - line.trimStart().length === indent).map((line) => line.trimStart());
}

const YAML_KEY = /^(?:([a-zA-Z0-9_-]+)|'([a-zA-Z0-9_-]+)'|"([a-zA-Z0-9_-]+)")\s*:/;
export function activeFrontmatterKeys(frontmatter) {
  const keys = topLevelLines(frontmatter).map((line) => YAML_KEY.exec(line)?.slice(1).find(Boolean));
  return LIVE_KEYS.filter((key) => keys.includes(key));
}

export function needsFrontmatterReview(frontmatter) {
  return topLevelLines(frontmatter).some((line) => !YAML_KEY.test(line) || /^<<\s*:/.test(line));
}

function visibleMarkdown(source) {
  let fence;
  return source.replace(/<!--[\s\S]*?(?:-->|$)/g, "").split(/\r?\n/).map((line) => {
    const marker = /^ {0,3}(~~~+|`{3,})(.*)$/.exec(line);
    if (fence) {
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) fence = undefined;
      return "";
    }
    if (marker) {
      fence = marker[1];
      return "";
    }
    return line;
  });
}

const MAPPINGS = [
  ["Tools", /^Task$/, /^`run_subagent`\..*`read_subagent`/, "run_subagent and read_subagent"],
  ["Tools", /^AskQuestion$/, /^`ask_user_question`\./, "ask_user_question"],
  ["Tools", /\btodolist\b/, /^`todo_write`\./, "todo_write"],
  ["Subagent fields", /^subagent_type: generalPurpose$/, /^Profile `subagent_general`\./, "subagent_general"],
  ["Subagent fields", /^run_in_background: true$/, /^`is_background: true`\./, "is_background: true"],
  ["Subagent fields", /^resume$/, /^`resume` with\b/, "resume"],
];

export function mappingProblems(adapter, users = new Map()) {
  const sections = new Map();
  const lines = visibleMarkdown(adapter);
  let section = "";
  for (let i = 0; i < lines.length; i++) {
    const heading = /^ {0,3}(#{1,6})\s+(.+)$/.exec(lines[i]);
    if (heading) section = heading[1] === "##" ? heading[2].trim() : "";
    if (!/^ {0,3}\|\s*Cursor\s*\|\s*Devin\s*\|\s*$/.test(lines[i])
      || !/^ {0,3}\|\s*:?-+:?\s*\|\s*:?-+:?\s*\|\s*$/.test(lines[i + 1] ?? "")) continue;
    if (!sections.has(section)) sections.set(section, []);
    i += 2;
    for (; i < lines.length; i++) {
      const row = /^ {0,3}\|([^|]*)\|([^|]*)\|\s*$/.exec(lines[i]);
      if (!row) break;
      sections.get(section).push([row[1].trim(), row[2].trim()]);
    }
    i--;
  }
  const visible = lines.join("\n");
  const problems = [];
  for (const [section, key, target, label] of MAPPINGS) {
    const rows = (sections.get(section) ?? []).filter(([from]) => key.test(from.replaceAll("`", "")));
    if (rows.length !== 1 || !target.test(rows[0][1])) {
      problems.push("Devin adapter must have one " + key.source + " mapping to " + label + " in " + section);
    }
  }
  for (const [key, using] of users) {
    // Some mappings are prose sections or describe multiple alternatives.
    if (!visible.includes(key)) problems.push("Devin adapter has no explanation for " + key + ", used by " + using.join(", "));
  }
  return problems;
}
