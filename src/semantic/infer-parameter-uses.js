import { bindingTargets } from "../ast/binding-targets.js";
import { sameType, typeName } from "./value-types.js";
import { walkParameterBody } from "./walk-parameter-body.js";
import { hasCallSpread } from "./call-argument-spread.js";
import { arithmeticOperators, orderingOperators } from "./numeric-operators.js";

const operands = new Set([...arithmeticOperators, ...orderingOperators]);
const evidence = new Set(["string", "number", "boolean", "bytes"]);

export function inferParameterUses(parameters, body, outer, symbols, fail) {
  const candidates = new Set(parameters.filter(({ pattern, rest, fallback }) =>
    pattern.kind === "identifier" && !rest && fallback === null).map(({ pattern }) => pattern.name));
  const parameterNames = new Set(parameters.flatMap(({ pattern }) =>
    [...bindingTargets(pattern)].map(({ target }) => target.name)));
  const uses = new Map();
  const writes = new Set();
  const record = (arg, type, shadowed) => {
    if (!evidence.has(type) || arg.kind !== "identifier" || arg.member ||
        shadowed.has(arg.name) || !candidates.has(arg.name)) return;
    if (!uses.has(arg.name)) uses.set(arg.name, []);
    uses.get(arg.name).push({ arg, type });
  };
  function visit(node, shadowed) {
    if (node.kind === "assignment" && node.target.kind === "identifier" && !node.target.member &&
        !shadowed.has(node.target.name)) writes.add(node.target.name);
    if (node.kind === "call") {
      const { callee, args } = node;
      if (hasCallSpread(args)) return;
      if (!shadowed.has(callee.name) && !parameterNames.has(callee.name) && !outer?.shadows(callee.name)) {
        const symbol = symbols.get(callee.name);
        const target = callee.member ? symbol?.namespace?.get(callee.member.name) : symbol;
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
  if (candidates.size) walkParameterBody(body, visit);
  const inferred = new Map();
  for (const [name, evidence] of uses) {
    if (writes.has(name)) continue;
    const first = evidence[0].type;
    for (const { arg, type } of evidence) {
      if (!sameType(first, type)) {
        fail(arg, `Callable parameter '${name}' has conflicting uses requiring ${typeName(first)} and ${typeName(type)}`);
      }
    }
    inferred.set(name, first);
  }
  return inferred;
}
