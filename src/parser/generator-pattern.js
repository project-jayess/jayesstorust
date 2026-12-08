import { declarationTargets } from "../ast/binding-targets.js";
import { prepareGeneratorChoice, preparedGeneratorField, resumeGeneratorChoice } from "./generator-choice.js";
import { splitGeneratorSuspensions } from "./generator-value-steps.js";

const suspends = (value) => value?.kind === "directYield";

function suspendingPattern(target) {
  return suspends(target) || target.entries?.some(({ member, fallback, target }) =>
    suspends(member.subscript) || suspends(fallback) || suspendingPattern(target));
}

export function lowerGeneratorPattern(statement, failAt) {
  if (!["destructure", "patternAssignment"].includes(statement?.kind) || !suspendingPattern(statement.target)) return;
  const { offset, mutable } = statement;
  const assignment = statement.kind === "patternAssignment";
  const pendingBindings = new Set();
  for (const target of declarationTargets(statement)) {
    if (pendingBindings.has(target.name)) failAt(target.offset, `Duplicate binding '${target.name}'`);
    pendingBindings.add(target.name);
  }
  const statements = [];
  let index = 0;

  function hidden() {
    return { kind: "identifier", name: `#pattern-${offset}-${index++}`, offset };
  }

  function save(value) {
    const target = hidden();
    statements.push({ kind: "declaration", target, mutable: false, value, offset });
    return { ...target };
  }

  function deferredDefault(projected, fallback) {
    const offset = fallback.offset;
    const value = prepareGeneratorChoice("patternDefault", projected, [fallback], offset);
    const target = hidden();
    const before = [{ kind: "declaration", target, mutable: false, value, offset }];
    const stage = { before, prepared: true, value: preparedGeneratorField(target, 0), offset };
    return { kind: "directYield", stages: [stage], resumed: resumeGeneratorChoice(target), offset };
  }

  function visit(pattern, source) {
    const excludedNames = [];
    const excludedKeys = [];
    for (const { member, target, fallback } of pattern.entries) {
      let key = member;
      if (pattern.kind === "objectPattern") {
        if (member.restFrom !== undefined) {
          key = { ...member, restExcludedNames: excludedNames, restExcludedKeys: excludedKeys };
        } else if (member.subscript && member.subscript.kind !== "string") {
          key = { ...member, subscript: save(member.subscript) };
          excludedKeys.push({ ...key.subscript });
        } else {
          excludedNames.push(member.subscript?.value ?? member.name);
        }
      }
      const projected = hidden();
      const defer = suspends(fallback);
      const entry = { member: key, target: projected, fallback: defer ? null : fallback };
      statements.push({
        kind: "destructure", target: { ...pattern, entries: [entry] }, mutable: false,
        value: { ...source }, offset: target.offset,
      });
      const value = defer ? deferredDefault({ ...projected }, fallback) : { ...projected };
      if (target.entries && suspendingPattern(target)) visit(target, save(value));
      else {
        const kind = target.entries ? statement.kind : assignment ? "assignment" : "declaration";
        // Destructuring projects the value before evaluating the write target.
        const assigned = assignment && defer ? save(value) : value;
        statements.push({ kind, target, value: assigned, mutable, offset: target.offset });
      }
    }
  }

  visit(statement.target, save(statement.value));
  return { statements, pendingBindings: [...pendingBindings] };
}

export function appendGeneratorPattern(scopes, pattern, prefix = []) {
  let scope = scopes.open(prefix, pattern.pendingBindings);
  for (const statement of pattern.statements) {
    const suspensions = splitGeneratorSuspensions(statement);
    if (suspensions.length) {
      scopes.suspend(scope, suspensions);
      scope = scopes.open([]);
    }
    scope.prefix.push(statement);
  }
  return scope;
}
