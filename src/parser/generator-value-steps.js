import { declarationTargets } from "../ast/binding-targets.js";
import { saveAssignmentTarget } from "./generator-assignment.js";
import { generatorStage } from "./generator-stage.js";

const terminal = new Set(["generatorReturn", "generatorTransfer", "throw"]);

export function endsGeneratorScope(step) {
  return step.terminal || step.delegateReturn || step.completion && terminal.has(step.body.at(-1)?.kind);
}

function takeSuspensions(statement, key) {
  const suspension = statement[key];
  if (suspension?.kind !== "directYield") return [];
  statement[key] = suspension.resumed;
  const pendingBindings = declarationTargets(statement).map(({ name }) => name);
  return suspension.stages.map((stage) => ({ ...stage, pendingBindings }));
}

export function splitGeneratorSuspensions(statement) {
  const assignment = statement.kind === "assignment";
  const target = assignment ? takeSuspensions(statement, "target") : [];
  const value = takeSuspensions(statement, "value");
  if (assignment && value.length) {
    statement.target = saveAssignmentTarget(statement.target, value[0]);
  }
  return [...target, ...value];
}

export function generatorYieldStep({ offset, value, pendingBindings, prepared, delegate }, prefix = []) {
  return generatorStage([...prefix, { kind: "return", value, offset }], offset,
    { pendingBindings, delegate: prepared || delegate, forwardsInput: delegate && !prepared });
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
      steps = [generatorStage([...leading, ...before, { kind: "return", value, offset }], offset,
        { delegate: true, pendingBindings, terminal })];
    }
  }
  return steps;
}

export function splitGeneratorControlValue(value, prefix, resume) {
  if (value.kind !== "directYield") return [resume(value, prefix)];
  return suspendedGeneratorSteps(value.stages, prefix, resume(value.resumed, []));
}

export function suspendGeneratorStatement(statement, prefix, flags) {
  const suspensions = splitGeneratorSuspensions(statement);
  const step = generatorStage(suspensions.length ? [statement] : [...prefix, statement], statement.offset, flags);
  return suspensions.length ? suspendedGeneratorSteps(suspensions, prefix, step) : [step];
}
