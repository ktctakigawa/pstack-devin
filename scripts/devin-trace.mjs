const unknown = "UNVERIFIED";
const safeName = (value) => typeof value === "string" && /^[a-zA-Z0-9_.:-]{1,100}$/.test(value) ? value : undefined;
const number = (value) => Number.isFinite(value) && value >= 0 ? value : unknown;

function classify(requested, actual) {
  return requested && actual ? (requested === actual ? "MATCH" : "MISMATCH") : unknown;
}

export function testOrder(evidence) {
  const source = Date.parse(evidence.first_source_change_at);
  const tests = Date.parse(evidence.first_test_change_at);
  const failure = Date.parse(evidence.first_failed_test_at);
  if (source < tests) return "IMPLEMENTATION_FIRST";
  if (tests <= failure && failure < source) return "TEST_FIRST";
  if (tests <= source && source < failure) return "IMPLEMENTATION_BEFORE_RECORDED_FAILURE";
  return unknown;
}

function resultFor(step, call) {
  return step.observation?.results?.find(({ source_call_id }) => source_call_id === call.tool_call_id);
}

export function inspectSkillDocuments(trace, documents) {
  const observed = {};
  for (const [path, body] of Object.entries(documents)) {
    const match = trace.steps.find((step) => {
      if (path === "skills/poteto-mode/SKILL.md") {
        return step.source === "user" && typeof step.message === "string"
          && step.message.startsWith(body)
          && (step.message === body || /^\s/.test(step.message.slice(body.length)));
      }
      return (step.tool_calls ?? []).some((call) => {
        if (call.function_name !== "exec") return false;
        const command = call.arguments?.command;
        if (typeof command !== "string" || !/\bcat\s/.test(command) || !command.includes(path)) return false;
        const content = resultFor(step, call)?.content;
        return typeof content === "string" && content.includes("\n" + body + "\n") && /(?:^|\n)Exit code: 0\s*$/.test(content);
      });
    });
    observed[path] = match ? { status: "OBSERVED", step: match.step_id } : { status: unknown };
  }
  return observed;
}

export function summarizeTrace(trace, evidence = {}, documents = {}) {
  if (!Array.isArray(trace?.steps) || typeof trace.session_id !== "string") {
    throw new Error("Expected a Devin trajectory export with session_id and steps");
  }
  const profiles = evidence.requested_profiles ?? {};
  const expectedModel = safeName(evidence.requested_model);
  const observedModels = [...new Set(trace.steps.filter((step) => step.source === "agent")
    .map((step) => safeName(step.model_name)).filter(Boolean))];
  const actualModel = observedModels.length === 1 ? observedModels[0] : undefined;
  const children = evidence.session_id === trace.session_id && Array.isArray(evidence.children) ? evidence.children : [];
  const calls = [];
  const commands = new Set();
  const skillCommand = typeof evidence.skill_command === "string" ? evidence.skill_command.replace(/^\//, "") : "";
  const reportedChildIds = new Set();

  for (const step of trace.steps) {
    for (const call of step.tool_calls ?? []) {
      const args = call.arguments ?? {};
      const result = resultFor(step, call);
      const content = typeof result?.content === "string" ? result.content : "";
      const command = typeof args.command === "string" ? args.command.replace(/^\//, "") : "";
      if (call.function_name === "skill" && result
        && /^(?:[a-zA-Z0-9_.-]+\/)*[a-zA-Z0-9_.-]+:[a-z0-9-]+$/.test(command)
        && (command.startsWith("pstack:") || command === skillCommand)) {
        commands.add("/" + command);
      }
      if (call.function_name === "run_subagent") {
        const childId = /^(?:Background )?[Ss]ubagent started with agent_id=([a-z0-9-]+)(?=[.\s]|$)/.exec(content)?.[1]
          ?? /^[Ss]ubagent ([a-z0-9-]+) completed\b/.exec(content)?.[1];
        if (childId) reportedChildIds.add(childId);
        calls.push({
          spawnStep: step.step_id,
          childId,
          profile: safeName(args.profile) ?? unknown,
          background: typeof args.is_background === "boolean" ? args.is_background : unknown,
          spawn: childId ? "OBSERVED" : unknown,
          reads: [],
        });
      }
      if (call.function_name === "read_subagent" && reportedChildIds.has(args.agent_id)) {
        const spawn = calls.findLast(({ childId }) => childId === args.agent_id);
        const prefix = "Subagent " + args.agent_id + " ";
        const state = content.startsWith(prefix + "completed") ? "COMPLETED"
          : content.startsWith(prefix + "is still running") ? "RUNNING" : unknown;
        spawn.reads.push({ step: step.step_id, state });
      }
    }
  }

  for (const call of calls) {
    const matches = children.filter(({ agent_id }) => agent_id === call.childId && call.childId);
    const child = matches.length === 1 ? matches[0] : undefined;
    const config = Object.hasOwn(profiles, call.profile) ? profiles[call.profile] : {};
    const configuredModel = safeName(config?.model ?? config);
    const runtimeModel = safeName(child?.model);
    const configuredEffort = safeName(config?.reasoning_effort);
    const runtimeEffort = safeName(child?.reasoning_effort);
    const configuredFast = typeof config?.fast === "boolean" ? config.fast : undefined;
    const runtimeFast = typeof child?.fast === "boolean" ? child.fast : undefined;
    const inheritance = call.profile === "subagent_general";
    const expectedChildModel = inheritance ? actualModel : configuredModel;
    call.requestedModel = expectedChildModel ?? unknown;
    call.runtimeModel = runtimeModel ?? unknown;
    call.modelStatus = classify(expectedChildModel, runtimeModel);
    call.requestedEffort = configuredEffort ?? unknown;
    call.runtimeEffort = runtimeEffort ?? unknown;
    call.effortStatus = classify(configuredEffort, runtimeEffort);
    call.requestedFast = configuredFast ?? unknown;
    call.runtimeFast = runtimeFast ?? unknown;
    call.fastStatus = configuredFast === undefined || runtimeFast === undefined ? unknown
      : configuredFast === runtimeFast ? "MATCH" : "MISMATCH";
    call.tools = Array.isArray(child?.tools) ? child.tools.map(safeName).filter(Boolean) : unknown;
  }

  const times = trace.steps.map(({ timestamp }) => Date.parse(timestamp)).filter(Number.isFinite);
  const metrics = trace.final_metrics;
  return {
    requestedModel: expectedModel ?? unknown,
    runtimeModel: actualModel ?? unknown,
    modelStatus: classify(expectedModel, actualModel),
    observedModels,
    skillCalls: [...commands],
    skillDocuments: inspectSkillDocuments(trace, documents),
    delegation: calls,
    timing: {
      wallMs: number(evidence.wall_ms),
      traceSpanMs: times.length > 1 ? Math.max(...times) - Math.min(...times) : unknown,
    },
    usage: {
      promptTokens: number(metrics?.total_prompt_tokens),
      completionTokens: number(metrics?.total_completion_tokens),
      cachedTokens: number(metrics?.total_cached_tokens),
    },
    testFirst: testOrder(evidence),
  };
}
