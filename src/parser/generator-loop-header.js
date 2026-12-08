import { splitGeneratorSuspensions, suspendedGeneratorSteps } from "./generator-value-steps.js";
import { appendGeneratorPattern, lowerGeneratorPattern } from "./generator-pattern.js";
import { generatorBody, generatorScopes } from "./generator-scopes.js";
import { generatorStage } from "./generator-stage.js";

export function generatorLoopHeader(statements, offset, failAt, tail = []) {
  const pattern = lowerGeneratorPattern(statements[0], failAt);
  if (pattern) {
    const scopes = generatorScopes();
    const scope = appendGeneratorPattern(scopes, pattern);
    if (tail.length) scope.steps.push(generatorStage(tail, offset, { delegate: true }));
    return { body: generatorBody(scopes.scopes, offset, true), suspends: true };
  }
  const suspensions = statements.length ? splitGeneratorSuspensions(statements[0]) : [];
  const body = [...statements, ...tail];
  if (!suspensions.length) return { body, suspends: false };
  const resume = generatorStage(body, offset, {
    delegate: tail.length > 0, completion: tail.length === 0,
  });
  const value = { kind: "generator", steps: suspendedGeneratorSteps(suspensions, [], resume), offset };
  return { body: [{ kind: "return", value, offset }], suspends: true };
}
