import { isScalarStorage, joinTypes, sameType } from "./value-types.js";
import { declarationTargets } from "../ast/binding-targets.js";
import { collectLocalWriteTypes, scalarStorageType } from "./local-write-types.js";
import { parameterStatements } from "./parameter-statements.js";
import { inferExpressionShape } from "./infer-expression-shape.js";
import { expandCallArguments, hasCallSpread } from "./call-argument-spread.js";
import { iterationPlan } from "./check-iteration.js";
import { inferPatternShape } from "./infer-pattern-shape.js";
import { probeProjection } from "./probe-projection.js";
import { inferCallableResult, inferCallableShape } from "./infer-callable-shape.js";
import { collectRecursiveReturnEvidence, summarizeRecursiveReturns } from "./recursive-return-evidence.js";
import { hasUnresolvedShape } from "./infer-aggregate-shape.js";
import { broken, catchEffect, continued, finallyEffect, loopEffect, next, returned, switchEffect, thrown } from "./control-flow-effects.js";

export function inferScalarCall(node, context, symbols, active = new Set(), recursiveEvidence = false) {
  const { callee } = node;
  const args = hasCallSpread(node.args)
    ? expandCallArguments(node.args, (arg) => inferExpressionShape(arg, context)) : node.args;
  if (!args) return undefined;
  if (context.shadows(callee.name)) return inferCallableResult(callee, args, context);
  const symbol = symbols.get(callee.name);
  const target = callee.member ? symbol?.namespace?.get(callee.member.name) : symbol;
  const signature = target?.overloads?.get(args.length) ?? target;
  if (!signature) return undefined;
  if (active.has(signature)) {
    const assumption = context.recursiveAssumption;
    if (assumption?.fn !== signature || args.length !== assumption.argumentTypes.length) return undefined;
    const matches = args.every((arg, index) => sameType(inferExpressionShape(arg, context), assumption.argumentTypes[index]));
    return matches ? assumption.type : undefined;
  }
  if (signature.returnType) return signature.returnType;
  if (!signature.inferScalarReturn && !signature.inferReturnType) return undefined;
  const types = args.map((arg) => inferExpressionShape(arg, context));
  // A Jayess body can supply return evidence before every argument has a type.
  if ((!recursiveEvidence || signature.inferReturnType) && types.some(hasUnresolvedShape)) return undefined;
  if (signature.inferReturnType) {
    if (signature.parameterTypes.length !== args.length) return undefined;
    return probeProjection((unknown) => signature.inferReturnType(types, args, unknown));
  }
  active.add(signature);
  try {
    const summarize = (recursiveEvidence && signature.inferRecursiveReturn) || signature.inferScalarReturn;
    return summarize(types, active, context.recursiveAssumption);
  } finally {
    active.delete(signature);
  }
}

function scopeContext(bindings, parent, analysis) {
  const { symbols, active, recursiveEvidence, partialArguments } = analysis;
  const scope = {
    symbols,
    shadows: (name) => bindings.has(name) || parent.shadows(name),
    lookup: (name) => bindings.has(name) ? bindings.get(name) : parent.lookup(name),
    call: (node) => inferScalarCall(node, scope, symbols, active, recursiveEvidence),
    value: (node) => inferCallableShape(node, scope, symbols, active),
    asyncResult: (closure) =>
      scalarReturnSummary(closure, symbols, undefined, scope, { recursiveEvidence })([], active, scope.recursiveAssumption),
    iterationType: parent.iterationType,
    partialArguments,
    partialAggregates: recursiveEvidence,
    // A fallback can guess a recursive operand's type, but cannot establish a helper's independent result.
    recursiveEvidence: recursiveEvidence && !partialArguments,
    recursiveAssumption: parent.recursiveAssumption,
    withBindings: (nextBindings) => scopeContext(nextBindings, scope, analysis),
  };
  return scope;
}

function protectedReturns(statement, returns, context, analysis) {
  const cleanup = statement.cleanup ? collectReturns(statement.cleanup, returns, context, analysis) : next;
  if (cleanup === undefined || !(cleanup & next)) return cleanup;
  const protectedFlow = collectReturns(statement.body, returns, context, analysis);
  if (protectedFlow === undefined) return undefined;
  if (!statement.handler) return finallyEffect(protectedFlow, cleanup);
  const handler = collectReturns(statement.handler, returns, context, analysis);
  return handler === undefined ? undefined : finallyEffect(catchEffect(protectedFlow, handler), cleanup);
}

function collectReturns(body, returns, parent, analysis) {
  const { writes } = analysis;
  const bindings = new Map(body.flatMap(declarationTargets).map(({ name }) => [name, undefined]));
  const context = scopeContext(bindings, parent, analysis);
  const visit = (statements) => collectReturns(statements, returns, context, analysis);
  let flow = next;
  for (const statement of body) {
    if (!(flow & next)) break;
    let effect = next;
    switch (statement.kind) {
      case "return": {
        if (analysis.recursiveEvidence) collectRecursiveReturnEvidence(statement.value, context, returns);
        else {
          const type = inferExpressionShape(statement.value, context);
          if (!isScalarStorage(type) && type?.kind !== "asyncTask") return undefined;
          returns.push(type);
        }
        effect = returned;
        break;
      }
      case "throw":
        effect = thrown;
        break;
      case "break":
        effect = broken;
        break;
      case "continue":
        effect = continued;
        break;
      case "expression":
      case "assignment":
        break;
      case "declaration":
        bindings.set(statement.target.name,
          scalarStorageType(inferExpressionShape(statement.value, context), writes.get(statement.target)));
        break;
      case "destructure": {
        const type = inferExpressionShape(statement.value, context);
        const fields = inferPatternShape(statement.target, type, context);
        for (const [target, field] of fields ?? []) {
          bindings.set(target.name, scalarStorageType(field, writes.get(target)));
        }
        break;
      }
      case "block":
        effect = visit(statement.body);
        break;
      case "try":
        effect = protectedReturns(statement, returns, context, analysis);
        break;
      case "if": {
        const yes = visit(statement.consequent);
        const no = statement.alternate ? visit(statement.alternate) : next;
        if (yes === undefined || no === undefined) return undefined;
        effect = yes | no;
        break;
      }
      case "while":
      case "for":
      case "doWhile": {
        const inner = visit(statement.body);
        if (inner === undefined) return undefined;
        effect = loopEffect(statement.kind, inner);
        break;
      }
      case "forEach": {
        const type = inferExpressionShape(statement.iterable, context);
        const element = iterationPlan(statement.mode, type)?.element;
        const iteration = { ...context, iterationType: (node) =>
          node === statement.value ? element : context.iterationType?.(node) };
        const inner = collectReturns(statement.body, returns, iteration, analysis);
        if (inner === undefined) return undefined;
        effect = loopEffect(statement.kind, inner);
        break;
      }
      case "switch": {
        const branches = statement.cases.map(({ body }) => visit(body));
        if (branches.includes(undefined)) return undefined;
        effect = switchEffect(statement.cases, branches);
        break;
      }
      default:
        return undefined;
    }
    if (effect === undefined) return undefined;
    flow = (flow & ~next) | effect;
  }
  return flow;
}

export function scalarReturnSummary(fn, symbols, moduleScope, captures, { recursiveEvidence = false } = {}) {
  return (types, active, recursiveAssumption) => {
    const body = [...parameterStatements(fn.parameters, types), ...fn.body];
    const writes = collectLocalWriteTypes(body, symbols, moduleScope, active, captures);
    const outer = captures ?? {
      shadows: (name) => moduleScope.bindings.has(name),
      lookup: (name) => moduleScope.bindings.get(name)?.type,
    };
    const inferred = [];
    const flow = collectReturns(body, inferred, { ...outer, recursiveAssumption }, {
      symbols, active, writes, recursiveEvidence,
      partialArguments: captures?.partialArguments || types.some(hasUnresolvedShape),
    });
    if (flow === undefined) return undefined;
    if (flow & next) inferred.push("null");
    if (recursiveEvidence) return summarizeRecursiveReturns(inferred);
    return inferred.length ? joinTypes(inferred) : undefined;
  };
}
