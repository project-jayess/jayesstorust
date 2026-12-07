import { splitGeneratorSuspensions, suspendedGeneratorSteps } from "./generator-value-steps.js";

export function generatorLoopHeader(statements, offset, tail = []) {
  const suspensions = statements.length ? splitGeneratorSuspensions(statements[0]) : [];
  const body = [...statements, ...tail];
  if (!suspensions.length) return { body, suspends: false };
  const resume = {
    kind: "closure", parameters: [], offset, body,
    delegate: tail.length > 0, completion: tail.length === 0,
  };
  const value = { kind: "generator", steps: suspendedGeneratorSteps(suspensions, [], resume), offset };
  return { body: [{ kind: "return", value, offset }], suspends: true };
}
