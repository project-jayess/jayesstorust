import { isScalarStorage, joinTypes, sameType } from "./value-types.js";
import { declarationTargets } from "../ast/binding-targets.js";
import { collectLocalWriteTypes, scalarStorageType } from "./local-write-types.js";
import { parameterStatements } from "./parameter-statements.js";
import { inferExpressionShape } from "./infer-expression-shape.js";
import { expandCallArguments, hasCallSpread, hasRuntimeSpread } from "./call-argument-spread.js";
import { iterationPlan } from "./check-iteration.js";
import { inferPatternShape } from "./infer-pattern-shape.js";
import { probeProjection } from "./probe-projection.js";
import { inferCallableResult, inferCallableShape, inferTypedCallableResult } from "./infer-callable-shape.js";
import { collectRecursiveReturnEvidence, hasKnownShape, summarizeRecursiveReturns } from "./recursive-return-evidence.js";
import { hasUnresolvedShape } from "./infer-aggregate-shape.js";
import { broken, catchEffect, continued, finallyEffect, loopEffect, next, returned, switchEffect, thrown } from "./control-flow-effects.js";
import { scanRefinementWrites } from "./guard-refinements.js";
import { inferGuardedReturns, inferReturnGuards } from "./infer-return-refinements.js";
import { classMethod } from "./class-declarations.js";
import { callSymbol } from "./namespace-bindings.js";
import { inferSuperDispatch } from "./class-super-dispatch.js";

export function inferScalarCall(node, context, symbols, active = new Set(), recursiveEvidence = false) {
  if (node.receiver) return undefined;
  const { callee } = node;
  if (callee.runtimeSuper) {
    return inferSuperDispatch(node, symbols, (direct) => inferScalarCall(direct, context, symbols, active, recursiveEvidence));
  }
  const args = hasCallSpread(node.args)
    ? expandCallArguments(node.args, (arg) => inferExpressionShape(arg, context), undefined, true) : node.args;
  if (!args) return undefined;
  const local = context.shadows(callee.name);
  const receiver = local && callee.member ? context.lookup(callee.name) : undefined;
  const method = local ? classMethod(symbols, receiver, callee.member) : undefined;
  if (local && !method) return node.construct ? undefined : inferCallableResult(callee, args, context);
  const target = local ? undefined : callSymbol(symbols, callee);
  const signature = method ?? target?.overloads?.get(args.length) ?? target;
  if (!signature) return undefined;
  if (signature.staticName) return inferTypedCallableResult(signature.type, args, context);
  if (hasRuntimeSpread(args)) return undefined;
  const argumentTypes = () => {
    const types = args.map((arg) => inferExpressionShape(arg, context));
    return method ? [receiver, ...types] : types;
  };
  if (active.has(signature)) {
    const assumption = context.recursiveAssumption;
    if (assumption?.fn !== signature) return undefined;
    const types = argumentTypes();
    if (types.length !== assumption.argumentTypes.length) return undefined;
    const matches = types.every((type, index) => sameType(type, assumption.argumentTypes[index]));
    return matches ? assumption.type : undefined;
  }
  if (signature.returnType) return signature.returnType;
  if (!signature.inferScalarReturn && !signature.inferReturnType) return undefined;
  const types = argumentTypes();
  // A Jayess body can supply return evidence before every argument has a type.
  if ((!recursiveEvidence || signature.inferReturnType) && types.some(hasUnresolvedShape)) return undefined;
  if (signature.inferReturnType) {
    if (signature.parameterTypes.length !== args.length) return undefined;
    return probeProjection((unknown) => signature.inferReturnType(types, args, unknown));
  }
  active.add(signature);
  try {
    const summarize = ((recursiveEvidence || signature.classRole) && signature.inferRecursiveReturn) || signature.inferScalarReturn;
    return summarize(types, active, context.recursiveAssumption);
  } finally {
    active.delete(signature);
  }
}

function scopeContext(bindings, parent, analysis, incoming) {
  const { symbols, active, recursiveEvidence, partialArguments } = analysis;
  const refinements = new Map();
  const scope = {
    symbols,
    shadows: (name) => bindings.has(name) || parent.shadows(name),
    lookup: (name) => refinements.get(name)?.refinement ?? (bindings.has(name) ? bindings.get(name) : parent.lookup(name)),
    ownsGuardedBinding: (name, owner = analysis) => analysis === owner &&
      (bindings.has(name) || parent.ownsGuardedBinding?.(name, owner)),
    applyRefinements: (facts) => {
      for (const [name, fact] of facts) refinements.set(name, fact);
    },
    guardedScope: recursiveEvidence ? (condition, truth) => {
      const { truthy, falsy } = inferReturnGuards(condition, scope, analysis.written);
      const facts = truth ? truthy : falsy;
      return facts.size ? scopeContext(new Map(), scope, analysis, facts) : scope;
    } : undefined,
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
  if (incoming) scope.applyRefinements([...incoming].filter(([name]) => !bindings.has(name)));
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

function collectReturns(body, returns, parent, analysis, refinements) {
  const { writes } = analysis;
  const bindings = new Map(body.flatMap(declarationTargets).map(({ name }) => [name, undefined]));
  const context = scopeContext(bindings, parent, analysis, refinements);
  const visit = (statements, facts) => collectReturns(statements, returns, context, analysis, facts);
  let flow = next;
  for (const statement of body) {
    if (!(flow & next)) break;
    let effect = next;
    switch (statement.kind) {
      case "return": {
        if (analysis.recursiveEvidence) collectRecursiveReturnEvidence(statement.value, context, returns);
        else {
          const type = inferExpressionShape(statement.value, context);
          if (!isScalarStorage(type) && type?.kind !== "asyncTask" &&
              !(context.recursiveAssumption && hasKnownShape(type))) return undefined;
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
      case "patternAssignment":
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
        if (analysis.recursiveEvidence) {
          effect = inferGuardedReturns(statement, visit, context, analysis.written);
          break;
        }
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
  return (types, active, recursiveAssumption, variadic) => {
    const body = [...parameterStatements(fn.parameters, types, variadic), ...fn.body];
    const writes = collectLocalWriteTypes(body, symbols, moduleScope, { active, captures, recursiveAssumption });
    const written = recursiveEvidence ? scanRefinementWrites(body).byNode.get(body) : undefined;
    const outer = captures ?? {
      shadows: (name) => moduleScope.bindings.has(name),
      lookup: (name) => moduleScope.bindings.get(name)?.type,
    };
    const inferred = [];
    const flow = collectReturns(body, inferred, { ...outer, recursiveAssumption }, {
      symbols, active, writes, written, recursiveEvidence,
      partialArguments: captures?.partialArguments || types.some(hasUnresolvedShape),
    });
    if (flow === undefined) return undefined;
    if (flow & next) inferred.push("null");
    if (recursiveEvidence) return summarizeRecursiveReturns(inferred);
    return inferred.length ? joinTypes(inferred) : undefined;
  };
}
