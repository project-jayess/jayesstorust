import { declarationTargets } from "../ast/binding-targets.js";
import { saveAssignmentTarget } from "./generator-assignment.js";

const terminal = new Set(["generatorReturn", "generatorTransfer", "throw"]);

export function endsGeneratorScope(step) {
  return step.terminal || step.delegateReturn || step.completion && terminal.has(step.body.at(-1)?.kind);
}

function takeSuspension(statement, key) {
  const suspension = statement[key];
  if (suspension?.kind !== "directYield") return undefined;
  statement[key] = suspension.resumed;
  return { ...suspension, pendingBindings: declarationTargets(statement).map(({ name }) => name) };
}

export function splitGeneratorSuspensions(statement) {
  const suspensions = [];
  const assignment = statement.kind === "assignment";
  const target = assignment ? takeSuspension(statement, "target") : undefined;
  if (target) suspensions.push(target);
  const value = takeSuspension(statement, "value");
  if (value) {
    if (assignment) statement.target = saveAssignmentTarget(statement.target, value);
    suspensions.push(value);
  }
  return suspensions;
}

export function generatorYieldStep({ offset, value, pendingBindings, prepared }, prefix = []) {
  return {
    kind: "closure", parameters: [], offset, pendingBindings, delegate: prepared,
    body: [...prefix, { kind: "return", value, offset }],
  };
}

export function suspendedGeneratorSteps(suspensions, prefix, resume) {
  let steps = [resume];
  const terminal = endsGeneratorScope(resume);
  for (let index = suspensions.length - 1; index >= 0; index--) {
    const suspension = suspensions[index];
    const { before, offset, pendingBindings } = suspension;
    const leading = index === 0 ? prefix : [];
    if (!before.length) steps.unshift(generatorYieldStep(suspension, leading));
    else {
      const value = { kind: "generator", steps: [generatorYieldStep(suspension), ...steps], offset };
      steps = [{
        kind: "closure", parameters: [], offset, delegate: true, pendingBindings, terminal,
        body: [...leading, ...before, { kind: "return", value, offset }],
      }];
    }
  }
  return steps;
}

export function splitGeneratorControlValue(value, prefix, resume) {
  if (value.kind !== "directYield") return [resume(value, prefix)];
  return suspendedGeneratorSteps([value], prefix, resume(value.resumed, []));
}
