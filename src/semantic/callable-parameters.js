import { arrayType, isFunctionType, nullable, recordType, sameType } from "./value-types.js";
import { inferExpressionShape } from "./infer-expression-shape.js";
import { inferPatternShape } from "./infer-pattern-shape.js";
import { bindingTargets } from "../ast/binding-targets.js";
import { inferScalarCall } from "./infer-scalar-call.js";
import { patternKeyChoices } from "../ast/pattern-key-choices.js";
import { inferParameterUses } from "./infer-parameter-uses.js";
import { addRestFields, inferRestUses } from "./infer-rest-uses.js";

function parameterScope(bindings, parent, symbols, active) {
  const scope = {
    symbols,
    shadows: (name) => bindings.has(name) || Boolean(parent?.shadows(name)),
    lookup: (name) => bindings.has(name) ? bindings.get(name) : parent?.lookup(name),
    call: (node) => inferScalarCall(node, scope, symbols, active),
    withBindings: (next) => parameterScope(next, scope, symbols, active),
  };
  return scope;
}

export function callableParameterTypes(parameters, expected, node, fail, { outer, symbols, active, body }) {
  if (isFunctionType(expected)) {
    const hasRest = parameters.at(-1)?.rest;
    const types = expected.allowParameterPrefix && !hasRest
      ? expected.parameters.slice(0, parameters.length) : expected.parameters;
    const hasMissingRequired = parameters.slice(types.length).some(({ fallback, rest }) => fallback === null && !rest);
    if ((!hasRest && types.length > parameters.length) || hasMissingRequired) {
      fail(node, `Callback cannot accept the expected ${types.length} arguments`);
    }
    return types;
  }
  const bindings = new Map(parameters.flatMap(({ pattern }) =>
    [...bindingTargets(pattern)].map(({ target }) => [target.name, undefined])));
  const scope = parameterScope(bindings, outer, symbols, active);
  const value = body.length === 1 && body[0].kind === "return" ? body[0].value : undefined;
  const parameterBody = value?.kind === "asyncTask" || value?.kind === "asyncGenerator" ? value.closure.body : body;
  const uses = inferParameterUses(parameters, parameterBody, outer, symbols, fail);
  const restUses = inferRestUses(parameters, parameterBody);
  return parameters.flatMap(({ pattern, rest, fallback }) => {
    if (rest) {
      if (pattern.kind !== "identifier") fail(pattern, "Destructured rest parameters require an expected signature");
      return [uses.get(pattern.name) ?? { kind: "vector", element: "number", restMinimum: 0 }];
    }
    const type = fallback === null ? uses.get(pattern.name) ?? patternType(pattern, restUses, fail) : inferExpressionShape(fallback, scope);
    if (type === undefined) fail(fallback, "Cannot infer callable parameter default without an expected signature");
    const projected = inferPatternShape(pattern, type, scope);
    for (const [target, field] of projected ?? []) {
      bindings.set(target.name, field);
    }
    return [fallback === null ? type : nullable(type)];
  });
}

function patternType(pattern, restUses, fail) {
  if (pattern.kind === "identifier") return "number";
  const array = pattern.kind === "arrayPattern";
  const fields = new Map();
  for (const { member, target, fallback } of pattern.entries) {
    if (member.restFrom !== undefined) continue;
    if (fallback !== null) fail(target, "Callable destructuring requires fixed fields without defaults");
    const keys = patternKeyChoices(member);
    if (!array && (!keys || keys.some((key) => typeof key !== "string"))) {
      fail(member, "Callable destructuring requires a literal object key or a finite choice of literal keys");
    }
    const type = patternType(target, restUses, fail);
    for (const key of keys) {
      if (fields.has(key) && !sameType(type, fields.get(key))) {
        fail(target, "Callable destructuring uses incompatible patterns for the same field");
      }
      fields.set(key, type);
    }
  }
  addRestFields(pattern, fields, restUses, fail);
  if (!array) return recordType(fields);
  const length = Math.max(pattern.entries.at(-1)?.member.restFrom ?? 0, fields.size ? Math.max(...fields.keys()) + 1 : 0);
  return arrayType(Array.from({ length }, (_, index) => fields.get(index) ?? "number"));
}
