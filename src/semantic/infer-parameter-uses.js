import { bindingTargets } from "../ast/binding-targets.js";
import { sameType, typeName } from "./value-types.js";
import { walkParameterBody } from "./walk-parameter-body.js";
import { hasCallSpread } from "./call-argument-spread.js";
import { arithmeticOperators, orderingOperators } from "./numeric-operators.js";
import { callSymbol } from "./namespace-bindings.js";
import { inferredRestLength } from "./infer-rest-uses.js";
import { restIndexChoices } from "./rest-index.js";

const operands = new Set([...arithmeticOperators, ...orderingOperators]);
const evidence = new Set(["string", "number", "boolean", "bytes"]);

export function inferParameterUses(parameters, body, outer, symbols, fail) {
  const candidates = new Set(parameters.filter(({ pattern, rest, fallback }) =>
    pattern.kind === "identifier" && !rest && fallback === null).map(({ pattern }) => pattern.name));
  const parameterNames = new Set(parameters.flatMap(({ pattern }) =>
    [...bindingTargets(pattern)].map(({ target }) => target.name)));
  const final = parameters.at(-1);
  const rest = final?.rest && final.pattern.kind === "identifier" ? final.pattern : undefined;
  const uses = new Map();
  const writes = new Set();
  function addUse(name, arg, type, index) {
    if (!uses.has(name)) uses.set(name, []);
    uses.get(name).push({ arg, type, index });
  }

  function recordRest(arg, type, required = true) {
    if (arg.kind === "conditional") {
      recordRest(arg.consequent, type, required);
      recordRest(arg.alternate, type, required);
      return;
    }
    if (arg.kind === "binary" && arg.operator === "??") {
      recordRest(arg.left, type, false);
      recordRest(arg.right, type, required);
      return;
    }
    if (arg.kind !== "member" || arg.object.kind !== "identifier" || arg.object.name !== rest.name) return;
    for (const key of restIndexChoices(arg.member) ?? []) {
      addUse(rest.name, arg, type, required ? key : undefined);
    }
  }

  const record = (arg, type, shadowed) => {
    if (!evidence.has(type)) return;
    if (rest && !shadowed.has(rest.name)) recordRest(arg, type);
    if (arg.kind === "identifier" && !arg.member && !shadowed.has(arg.name) && candidates.has(arg.name)) {
      addUse(arg.name, arg, type);
    }
  };
  function visit(node, shadowed) {
    if (node.kind === "assignment" && node.target.kind === "identifier" && !node.target.member &&
        !shadowed.has(node.target.name)) writes.add(node.target.name);
    if (node.kind === "call") {
      const { callee, args } = node;
      if (hasCallSpread(args)) return;
      if (!node.receiver && !shadowed.has(callee.name) && !parameterNames.has(callee.name) && !outer?.shadows(callee.name)) {
        const target = callSymbol(symbols, callee);
        const signature = target?.overloads?.get(args.length) ?? target;
        if (signature?.parameterTypes?.length === args.length && !signature.checkArguments) {
          args.forEach((arg, index) => record(arg, signature.parameterTypes[index], shadowed));
        }
      }
    } else if (node.kind === "unary" && node.operator !== "!") {
      record(node.operand, "number", shadowed);
    } else if (node.kind === "binary" && operands.has(node.operator)) {
      record(node.left, "number", shadowed);
      record(node.right, "number", shadowed);
    }
  }
  if (candidates.size || rest) walkParameterBody(body, visit);
  const inferred = new Map();
  for (const [name, constraints] of uses) {
    if (writes.has(name)) continue;
    const first = constraints[0].type;
    for (const { arg, type } of constraints) {
      if (!sameType(first, type)) {
        const subject = name === rest?.name ? "rest parameter" : "parameter";
        fail(arg, `Callable ${subject} '${name}' has conflicting uses requiring ${typeName(first)} and ${typeName(type)}`);
      }
    }
    inferred.set(name, name === rest?.name ? {
      kind: "vector", element: first,
      restMinimum: inferredRestLength(rest, constraints.map(({ index }) => index), fail),
    } : first);
  }
  return inferred;
}
