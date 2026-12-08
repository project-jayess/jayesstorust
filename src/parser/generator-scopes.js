import { endsGeneratorScope, generatorYieldStep } from "./generator-value-steps.js";
import { generatorStage } from "./generator-stage.js";

export function generatorScopes() {
  const scopes = [];
  function open(prefix, pendingBindings) {
    const scope = { prefix, steps: [], pendingBindings };
    scopes.push(scope);
    return scope;
  }
  function suspend(scope, suspensions, prefix = []) {
    for (const suspension of suspensions) {
      if (suspension.before.length) {
        scope = open([...prefix, ...suspension.before], suspension.pendingBindings);
        prefix = [];
      }
      scope.steps.push(generatorYieldStep(suspension, prefix));
      prefix = [];
    }
    return scope;
  }
  return { scopes, open, suspend };
}

function reachableScopes(scopes) {
  const result = [];
  for (const scope of scopes) {
    const { steps } = scope;
    const end = steps.findIndex(endsGeneratorScope);
    result.push({ ...scope, steps: end === -1 ? steps : steps.slice(0, end + 1) });
    if (end !== -1) break;
  }
  return result;
}

export function generatorBody(scopes, offset, nested) {
  // Each declaration group introduces a lazy closure that owns the remaining steps.
  const reachable = reachableScopes(scopes);
  let continuation;
  for (let index = reachable.length - 1; index >= 0; index -= 1) {
    const { prefix, steps, pendingBindings } = reachable[index];
    const [step] = steps;
    // A tail that only completes runs as a step without contributing a yield type.
    if (index > 0 && !continuation && (steps.length === 0 || (steps.length === 1 && step.completion))) {
      continuation = generatorStage([...prefix, ...(step?.body ?? [])], offset, { pendingBindings, completion: true });
      continue;
    }
    if (continuation) steps.push(continuation);
    const directly = index === 0 && !prefix.length && !pendingBindings?.length;
    const iterator = iteratorReturn(steps, offset, !nested && directly);
    if (directly) return [iterator];
    continuation = generatorStage([...prefix, iterator], offset, { pendingBindings, delegate: true });
  }
  return [iteratorReturn([continuation], offset, !nested)];
}

function iteratorReturn(steps, offset, root) {
  return { kind: "return", value: { kind: "generator", steps, offset, root }, offset };
}
