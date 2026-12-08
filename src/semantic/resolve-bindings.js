import { checkExpression, requireType } from "./check-expression.js";
import { checkReturnExpression, finalizeReturnExpressions } from "./check-return-expression.js";
import { containsFunction, functionType, joinTypes } from "./value-types.js";
import { checkPattern } from "./check-pattern.js";
import { callSymbol, symbolMembers } from "./namespace-bindings.js";
import { declarationTargets } from "../ast/binding-targets.js";
import { resolveCall } from "./resolve-call.js";
import { checkAssignedValue, checkAssignmentTarget } from "./check-assignment.js";
import { resolveFunctionValue } from "./resolve-function-value.js";
import { breakLabel, continueLabel } from "../ast/control-labels.js";
import { checkIteration } from "./check-iteration.js";
import { callableParameterTypes } from "./callable-parameters.js";
import { parameterStatements } from "./parameter-statements.js";
import { collectLocalWriteTypes, scalarStorageType } from "./local-write-types.js";
import { aggregateWriteRefinements, scanAggregateEffects } from "./aggregate-write-refinements.js";
import { aggregateLoopRefinements } from "./aggregate-loop-refinements.js";
import { captureStorageDepth } from "./container-value-types.js";
import { scopeWithPendingBindings } from "./pending-bindings.js";
import { broken, catchEffect, continued, finallyEffect, loopCanTestFalse, loopEffect, next, returned, switchEffect, thrown } from "./control-flow-effects.js";
import { clearWrittenRefinements, intersectRefinements, refineGuardBranch, refineNullAssignment, scanRefinementWrites } from "./guard-refinements.js";
import { addThrow, checkThrowEffect, checkThrow, prepareLocalCatch } from "./local-exceptions.js";
import { missingRecursiveResult } from "./recursive-signature-inference.js";
import { callableSignature } from "./variadic-signature.js";
import { classMethod } from "./class-declarations.js";
import { checkInstanceFieldRead } from "./check-instance-field-read.js";

export function resolveBindings(fn, functions, fail, moduleScope, recursiveAssumption, inference) {
  let nextId = 0;
  fn.calls = new Set();
  const deferredReturns = [];
  const writes = collectLocalWriteTypes(fn.body, functions, moduleScope, { recursiveAssumption });
  const refinementWrites = scanRefinementWrites(fn.body);
  const aggregateEffects = scanAggregateEffects(fn.body);
  const aggregateLoops = aggregateLoopRefinements(aggregateEffects.calls);
  const breakRefinements = new WeakMap();

  function declare(identifier, scope, mutable, type) {
    const { name } = identifier;
    if (scope.bindings.has(name)) fail(identifier, `Duplicate binding '${name}'`);
    const binding = { id: nextId++, mutable, type, owner: scope.closure, reassigned: false };
    scope.bindings.set(name, binding);
    identifier.binding = binding;
  }

  function lookup(name, scope) {
    for (let current = scope; current; current = current.parent) {
      if (current.bindings.has(name)) return current.bindings.get(name);
    }
  }

  function read(identifier, scope) {
    const { name } = identifier;
    const binding = lookup(name, scope);
    if (identifier.initializerField !== undefined) checkInstanceFieldRead(identifier, binding, scope.closure, fail);
    if (!binding) fail(identifier, `Unknown binding '${name}'`);
    if (!binding.type) fail(identifier, `Cannot use '${name}' before its declaration`);
    identifier.binding = binding;
    if (binding.staticName) {
      fn.accessesModuleState = true;
      return binding;
    }
    identifier.captured = scope.closure !== binding.owner;
    for (let closure = scope.closure; closure !== binding.owner; closure = closure.parent) {
      if (binding.mutable && containsFunction(binding.type)) {
        fail(identifier, "Mutable function captures are outside the current closure subset");
      }
      closure.captures.set(binding, identifier);
      if (binding.mutable) binding.cell = true;
    }
    return binding;
  }

  function readNamespaceMember(expression, scope) {
    const { name } = expression.object;
    const symbol = lookup(name, scope) ? undefined : functions.get(name);
    const members = symbolMembers(symbol);
    if (!members) return;
    const member = expression.member;
    const binding = members.get(member.name);
    if (symbol.classMembers) {
      if (member.subscript) fail(member, "Static class fields require dot access");
      if (!binding?.staticName) fail(member, `Class has no static field '${member.name}'`);
      if (binding.type === undefined) fail(member, `Cannot use static field '${member.name}' before its initializer`);
    } else if (!binding?.staticName) fail(member, `Namespace has no value export '${member.name}'`);
    expression.staticBinding = binding;
    fn.accessesModuleState = true;
    return binding.type;
  }

  function readType(identifier, scope, binding) {
    const fact = scope.refinements?.get(binding);
    if (!fact) return binding.type;
    const { refinement } = fact;
    identifier.refinement = refinement;
    return refinement;
  }

  function analyzeClosure(expression, parent, expected, catchTarget = expression.generatorStage ? parent.catchTarget : undefined) {
    parent = scopeWithPendingBindings(parent, expression.pendingBindings);
    const closure = {
      parent: parent.closure, captures: new Map(),
      asyncBody: expression.asyncBody, generatorStage: expression.generatorStage,
    };
    expression.captures = closure.captures;
    const result = {};
    const inferred = callableParameterTypes(expression.parameters, expected, expression, fail, {
      outer: {
        shadows: (name) => Boolean(lookup(name, parent)),
        lookup: (name) => lookup(name, parent)?.type,
      },
      symbols: functions,
      active: new Set(),
      body: expression.body,
    });
    const { types, variadic } = callableSignature(expression.parameters, inferred, expected);
    expression.body.unshift(...parameterStatements(expression.parameters, types, variadic));
    // The caller can run between generator pulls. Immutable bindings keep their narrowed type.
    const branchRefinements = expression.generatorStage
      ? [...(parent.refinements ?? [])].filter(([binding]) => !binding.mutable) : undefined;
    const flow = visitBlock(expression.body, parent, result, { closure, catchTarget, branchRefinements });
    if (flow & next) {
      appendImplicitReturn(expression.body, result, expression.offset);
    }
    if (closure.asyncBody) expression.rejection = result.throws;
    if ((flow & returned) && !result.type) fail(expression, missingRecursiveResult);
    const depth = captureStorageDepth([...closure.captures.keys()].map(({ type }) => type));
    const callable = functionType(types, result.type ?? "null", depth === 0, closure.asyncBody ? undefined : result.throws, variadic);
    if (depth > 0) callable.storageDepth = depth;
    return callable;
  }

  function visitBlock(body, parent, result, options = {}) {
    const { params = [], closure = parent?.closure ?? null, controls, moduleRoot, branchRefinements } = options;
    const sameFunction = parent?.closure === closure;
    const inherited = sameFunction ? parent.control : {};
    const boundaries = options.boundaries ?? (sameFunction ? parent.boundaries : undefined) ?? [];
    const catchTarget = options.catchTarget ?? (sameFunction ? parent.catchTarget : undefined);
    const control = controls ? { ...inherited, ...controls } : inherited;
    const inheritedRefinements = sameFunction ? parent.refinements : undefined;
    const refinements = new Map([...(inheritedRefinements ?? []), ...(branchRefinements ?? [])]);
    const scope = moduleRoot ? moduleScope : { parent, closure, control, boundaries, catchTarget, refinements, bindings: new Map() };
    for (const param of params) declare(param, scope, true, "number");
    if (!moduleRoot) {
      for (const statement of body) {
        for (const target of declarationTargets(statement)) declare(target, scope, statement.mutable);
      }
    }
    const aggregateFacts = aggregateWriteRefinements(aggregateEffects, options.aggregateInput);
    let escaping;
    const context = {
      fail,
      asyncBody: scope.closure?.asyncBody,
      throwEffect: (type, node) => checkThrowEffect(type, node, catchTarget, escaping, fail),
      read: (node) => read(node, scope),
      hasBinding: (name) => Boolean(lookup(name, scope)),
      callSymbol: (node) => callSymbol(functions, node),
      classMethod: (type, member) => classMethod(functions, type, member, fail),
      readValue: (node, expected) => lookup(node.name, scope)
        ? readType(node, scope, read(node, scope))
        : resolveFunctionValue(node, functions, fn.calls, fail, expected, inference) ?? read(node, scope).type,
      call: (node, types, tail, awaited) => resolveCall(node, types, {
        symbols: functions, calls: fn.calls, fail, inference,
        throwEffect: context.throwEffect, awaited,
        registerAsset: (expression, index) => {
          const input = expression.args[index];
          if (input.kind !== "string") fail(input, "Packaged asset paths require a string literal");
          (fn.assets ??= []).push({ expression, index, filename: moduleScope.filename, fail });
        },
        findBinding: (identifier) => {
          if (identifier.initializerField === undefined && !lookup(identifier.name, scope)) return undefined;
          const binding = read(identifier, scope);
          return { ...binding, type: readType(identifier, scope, binding) };
        },
        tailOwner: tail && !scope.closure && !result.suppressTail ? fn : undefined,
        deferTail: (expression) => deferredReturns.push(expression),
        accessModuleState: () => { fn.accessesModuleState = true; },
      }),
      closure: (node, expected, catchTarget) => analyzeClosure(node, scope, expected, catchTarget),
      namespaceMember: (node) => readNamespaceMember(node, scope),
      memberRefinement: aggregateFacts.read,
      withGuard: (condition, truth, check) => {
        const incoming = scope.refinements;
        const guards = refineGuardBranch(condition, truth, refinementWrites);
        if (!incoming || !guards.size) return check();
        scope.refinements = new Map([...incoming, ...guards]);
        try {
          return check();
        } finally {
          scope.refinements = incoming;
        }
      },
    };
    const keepVisibleRefinements = (facts) => {
      if (!scope.refinements) return;
      scope.refinements.clear();
      for (const [binding, fact] of facts) {
        if (lookup(fact.name, scope) === binding) scope.refinements.set(binding, fact);
      }
    };
    let flow = next;
    for (const statement of body) {
      aggregateFacts.enter(statement);
      const reachable = flow & next;
      const statementResult = reachable ? result : { ...result };
      escaping = result.moduleInitializer || scope.closure?.generatorStage ? undefined : statementResult;
      const check = () => visitStatement(statement, statementResult, reachable);
      const fallback = statement.kind === "return" ? returned : next;
      const effect = inference ? inference.check(check, fallback) : check();
      statement.endsBlock = !(effect & next);
      if (reachable) flow = (flow & ~next) | effect;
    }
    if (flow & next) options.onNext?.(refinements, aggregateFacts.snapshot());
    return flow;

    function visitStatement(statement, statementResult, reachable) {
      const directWrite = statement.kind === "assignment" && statement.target.kind === "identifier";
      if (!directWrite && statement.kind !== "if" && statement.kind !== "block") {
        clearWrittenRefinements(scope.refinements, refinementWrites.byNode.get(statement));
      }
      let effect = next;
      switch (statement.kind) {
        case "generatorTransfer":
          effect = thrown;
          break;
        case "generatorReturn":
          checkExpression(statement.value, context);
          effect = thrown;
          break;
        case "throw":
          checkThrow(statement, checkExpression(statement.value, context), catchTarget, escaping, fail);
          effect = thrown;
          break;
        case "try": {
          if (statement.handler) statement.localCatch = { type: "string" };
          const pendingResult = statement.cleanup
            ? { ...statementResult, type: undefined, throws: undefined, suppressTail: true } : statementResult;
          statement.tryTransfers = new Set();
          statement.pendingTransfers = new Set();
          const pendingBoundaries = statement.cleanup
            ? [...boundaries, statement.pendingTransfers] : boundaries;
          const protectedFlow = visitBlock(statement.body, scope, pendingResult, {
            boundaries: [...pendingBoundaries, statement.tryTransfers],
            catchTarget: statement.localCatch,
          });
          effect = protectedFlow;
          if (statement.handler) {
            prepareLocalCatch(statement);
            const caughtFlow = visitBlock(statement.handler, scope, pendingResult, { boundaries: pendingBoundaries });
            effect = catchEffect(protectedFlow, caughtFlow);
          }
          statement.tryReturns = Boolean(protectedFlow & returned);
          statement.tryContinues = Boolean(protectedFlow & next);
          if (statement.cleanup) {
            statement.pendingReturns = Boolean(effect & returned);
            statement.pendingContinues = Boolean(effect & next);
            const cleanupFlow = visitBlock(statement.cleanup, scope, statementResult);
            statement.pendingType = pendingResult.type;
            statement.cleanupContinues = Boolean(cleanupFlow & next);
            if (statement.cleanupContinues) {
              if (pendingResult.type) {
                statementResult.type = statementResult.type ? joinTypes([statementResult.type, pendingResult.type]) : pendingResult.type;
              }
              addThrow(statementResult, pendingResult.throws);
            }
            effect = finallyEffect(effect, cleanupFlow);
          }
          break;
        }
        case "block":
          effect = visitBlock(statement.body, scope, statementResult, {
            aggregateInput: aggregateFacts.snapshot(),
            onNext: reachable ? (facts, fields) => {
              keepVisibleRefinements(facts);
              aggregateFacts.merge([fields]);
            } : undefined,
          });
          break;
        case "if": {
          checkExpression(statement.condition, context);
          const paths = [];
          const fieldPaths = [];
          const branch = (body, truth) => {
            const branchRefinements = refineGuardBranch(statement.condition, truth, refinementWrites);
            return visitBlock(body ?? [], scope, statementResult, {
              branchRefinements,
              aggregateInput: aggregateFacts.snapshot(),
              onNext: (facts, fields) => { paths.push(facts); fieldPaths.push(fields); },
            });
          };
          const yes = branch(statement.consequent, true);
          const no = branch(statement.alternate, false);
          if (reachable) {
            keepVisibleRefinements(intersectRefinements(paths));
            aggregateFacts.merge(fieldPaths);
          }
          effect = yes | no;
          break;
        }
        case "while":
        case "for":
        case "forEach":
        case "doWhile": {
          const rebound = [...(refinementWrites.byNode.get(statement) ?? [])].map((name) => lookup(name, scope));
          const header = aggregateFacts.loopHeader(statement, rebound);
          if (statement.kind === "forEach") checkIteration(statement, context);
          else checkExpression(statement.condition, context);
          const controls = {
            break: { keyword: "break", label: breakLabel(statement), depth: boundaries.length },
            continue: { keyword: ["while", "forEach"].includes(statement.kind) ? "continue" : "break", label: continueLabel(statement), depth: boundaries.length },
          };
          const breakPaths = [];
          breakRefinements.set(controls.break, breakPaths);
          const fieldFlow = aggregateLoops.track(controls);
          const pretest = statement.kind === "while" || statement.kind === "for";
          const branchRefinements = pretest
            ? refineGuardBranch(statement.condition, true, refinementWrites) : undefined;
          const bodyFlow = visitBlock(statement.body, scope, statementResult, {
            controls, branchRefinements, onNext: fieldFlow.onNext, aggregateInput: header,
          });
          if (statement.update) visitBlock(statement.update, scope, statementResult, { aggregateInput: header });
          effect = loopEffect(statement.kind, bodyFlow);
          if (reachable && (effect & next)) {
            const paths = bodyFlow & broken ? breakPaths : [];
            if (loopCanTestFalse(statement.kind, bodyFlow)) {
              const conditionFacts = statement.condition
                ? refineGuardBranch(statement.condition, false, refinementWrites) : [];
              paths.push(new Map([...(scope.refinements ?? []), ...conditionFacts]));
            }
            keepVisibleRefinements(intersectRefinements(paths));
            aggregateFacts.merge(fieldFlow.exits(statement, bodyFlow, header));
          }
          break;
        }
        case "switch": {
          checkExpression(statement.discriminant, context);
          const controls = { break: { keyword: "break", label: breakLabel(statement), depth: boundaries.length } };
          const branches = statement.cases.map(({ label, body }) => {
            if (label) checkExpression(label, context);
            return visitBlock(body, scope, statementResult, { controls });
          });
          effect = switchEffect(statement.cases, branches);
          break;
        }
        case "break":
        case "continue":
          statement.transfer = control[statement.kind];
          if (!statement.transfer) {
            fail(statement, `'${statement.kind}' requires an enclosing loop${statement.kind === "break" ? " or switch" : ""}`);
          }
          for (const boundary of boundaries.slice(statement.transfer.depth)) boundary.add(statement.transfer);
          if (reachable) aggregateLoops.transfer(statement.transfer, boundaries.length, aggregateFacts.snapshot());
          if (reachable && statement.kind === "break") {
            // A protected transfer may still run cleanup before reaching its loop.
            const facts = statement.transfer.depth === boundaries.length ? scope.refinements : undefined;
            breakRefinements.get(statement.transfer)?.push(new Map(facts));
          }
          effect = statement.kind === "break" ? broken : continued;
          break;
        case "expression":
          checkExpression(statement.value, context);
          break;
        case "assignment": {
          const target = checkAssignmentTarget(statement.target, context);
          const actual = checkExpression(statement.value, context);
          checkAssignedValue(statement.target, actual, statement.value, target, fail);
          aggregateFacts.write(statement.target, actual);
          if (directWrite && scope.refinements) {
            scope.refinements.delete(statement.target.binding);
            const fact = refineNullAssignment(statement.target, actual, refinementWrites);
            if (fact) scope.refinements.set(fact.binding, fact);
          }
          break;
        }
        case "patternAssignment":
          checkPattern(statement.target, checkExpression(statement.value, context), context,
            (target, projected) => {
              checkAssignedValue(target, projected, target, checkAssignmentTarget(target, context), fail);
            });
          break;
        case "declaration":
        case "destructure":
          checkPattern(statement.target, checkExpression(statement.value, context), context, (target, type) => {
            target.initializerType = type;
            target.binding.type = target.binding.staticName ? type : scalarStorageType(type, writes.get(target));
          });
          break;
        case "return": {
          if (result.moduleInitializer) fail(statement, "Cannot return from a module initializer");
          const actual = checkReturnExpression(statement.value, context, deferredReturns, inference);
          if (actual) {
            statementResult.type = statementResult.type ? joinTypes([statementResult.type, actual]) : actual;
          }
          effect = returned;
          break;
        }
      }
      return effect;
    }
  }

  const moduleInitializer = fn.name === undefined;
  const result = { moduleInitializer };
  const flow = visitBlock(fn.body, moduleScope, result, { params: fn.params, moduleRoot: moduleInitializer });
  fn.throws = result.throws;
  fn.neverReturns = !(flow & (next | returned));
  if (!moduleInitializer && (flow & next)) appendImplicitReturn(fn.body, result, fn.name.offset);
  if ((flow & returned || deferredReturns.length) && !result.type) {
    fail(fn.name, missingRecursiveResult);
  }
  finalizeReturnExpressions(deferredReturns, result.type);
  return result.type ?? (moduleInitializer ? undefined : "null");
}

function appendImplicitReturn(body, result, offset) {
  const value = { kind: "null", type: "null", offset };
  body.push({ kind: "return", value, offset, endsBlock: true });
  result.type = result.type ? joinTypes([result.type, "null"]) : "null";
}
