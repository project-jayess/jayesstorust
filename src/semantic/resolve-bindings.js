import { checkExpression, requireType } from "./check-expression.js";
import { checkReturnExpression, finalizeReturnExpressions } from "./check-return-expression.js";
import { containsAsyncIterator, containsClosure, functionType, joinTypes, nullable } from "./value-types.js";
import { checkPattern } from "./check-pattern.js";
import { callSymbol, readSymbolMember } from "./namespace-bindings.js";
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
import { instanceMethodValue, resolveMethodValue } from "./method-values.js";
import { cursorCompletionShapes, distinctCompletionShapes, generatorCompletionAnalysis, rememberCursorBinding } from "./generator-completion-analysis.js";
import { classInstanceLayout } from "./class-instance-layout.js";
import { rememberResumeShapes } from "./generator-resume-shapes.js";
import { finishAsyncYields } from "./async-generator-types.js";
import { resolveSuperMemberValue } from "./super-member-value.js";
import { cursorBindingFacts } from "./cursor-binding-facts.js";
import { knownMemberName } from "../ast/class-member-name.js";
import { classKeySelection } from "./class-computed-names.js";
import { runtimeClassLookup } from "./runtime-class-lookup.js";
import { resolveRuntimeClassValue } from "./runtime-class-values.js";

export function resolveBindings(fn, functions, fail, moduleScope, recursiveAssumption, inference) {
  let nextId = 0;
  fn.calls = new Set();
  const accessModuleState = () => { fn.accessesModuleState = true; };
  const functionValues = { calls: fn.calls, fail, inference, accessModuleState };
  const generatorCompletion = generatorCompletionAnalysis();
  const deferredReturns = [];
  const writes = collectLocalWriteTypes(fn.body, functions, moduleScope, { recursiveAssumption });
  const refinementWrites = scanRefinementWrites(fn.body);
  const rootCursorFrame = { writers: refinementWrites.capturedWrites.get(fn.body) };
  const completedStages = new WeakMap();
  const reassignedNames = refinementWrites.byNode.get(fn.body);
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
    if (!identifier.captured) return binding;
    const holdsIterator = containsAsyncIterator(binding.type);
    const shared = binding.mutable && (reassignedNames?.has(name) || !holdsIterator);
    if (shared && containsClosure(binding.type)) {
      fail(identifier, holdsIterator ? "A reassigned async iterator capture can create an ownership cycle"
        : "Mutable function captures are outside the current closure subset");
    }
    for (let closure = scope.closure; closure !== binding.owner; closure = closure.parent) {
      closure.captures.set(binding, identifier);
      if (shared) binding.cell = true;
    }
    return binding;
  }

  function readNamespaceMember(expression, scope, expected, writing, check) {
    const { name } = expression.object;
    if (lookup(name, scope)) return undefined;
    if (writing && expression.object.superReceiver) fail(expression, "Cannot assign to a 'super' property");
    const plan = runtimeClassLookup(functions, expression.object, undefined, expression.member, "read");
    if (plan) return resolveRuntimeClassValue(expression, plan, check, expected, undefined, writing, functionValues);
    const binding = readSymbolMember(functions.get(name), expression.member, fail);
    if (!binding) return undefined;
    if (binding.classRole === "staticMethod") {
      return resolveMethodValue(expression, binding, functionValues, expected, undefined, writing);
    }
    expression.staticBinding = binding;
    const key = classKeySelection(binding, knownMemberName(expression.member), expression, functionValues);
    if (key) expression.classKey = { ...key, valueType: binding.type };
    accessModuleState();
    return key && !writing ? nullable(binding.type) : binding.type;
  }

  function readInstanceMethod(expression, receiver, expected, writing, check) {
    const { member } = expression;
    if (member.initializerFieldRead) return undefined;
    const plan = runtimeClassLookup(functions, expression.object ?? expression.receiver, receiver, member, "read");
    if (plan) {
      if (writing && member.superOwnerId) fail(member, "Cannot assign to a 'super' property");
      return resolveRuntimeClassValue(expression, plan, check, expected, receiver, writing, functionValues);
    }
    return resolveMethodValue(expression, instanceMethodValue(functions, receiver, member), functionValues, expected, receiver, writing);
  }

  function readType(identifier, scope, binding) {
    scope.cursorFacts?.read(identifier, binding);
    const fact = scope.refinements?.get(binding);
    if (!fact) return binding.type;
    const { refinement } = fact;
    identifier.refinement = refinement;
    return refinement;
  }

  function analyzeClosure(expression, parent, expected, catchTarget = expression.generatorStage ? parent.catchTarget : undefined, cursorFlow) {
    parent = scopeWithPendingBindings(parent, expression.pendingBindings);
    const cursorFrame = expression.generatorStage ? parent.closure?.cursorFrame ?? rootCursorFrame
      : { writers: refinementWrites.capturedWrites.get(expression) };
    const closure = {
      parent: parent.closure, captures: new Map(),
      cursorFrame,
      asyncBody: expression.asyncBody, generatorStage: expression.generatorStage,
      asyncYields: expression.asyncGenerator ? [] : undefined,
    };
    expression.captures = closure.captures;
    const result = { cursorReturns: [] };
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
    const flow = generatorCompletion.closure(expression.generatorStage, () =>
      visitBlock(expression.body, parent, result, {
        closure, catchTarget, branchRefinements, ...cursorFlow,
        onNext: cursorFlow?.cursorExit && (({ cursors }) => cursorFlow.cursorExit(undefined, cursors)),
      }));
    if (flow & next) {
      appendImplicitReturn(expression.body, result, expression.offset);
    }
    if (closure.asyncBody) expression.rejection = result.throws;
    if (closure.asyncYields) expression.yieldType = finishAsyncYields(closure.asyncYields);
    expression.returnCursorShapes = distinctCompletionShapes(result.cursorReturns);
    if ((flow & returned) && !result.type) fail(expression, missingRecursiveResult);
    const depth = captureStorageDepth([...closure.captures.keys()].map(({ type }) => type));
    const callable = functionType(types, result.type ?? "null", depth === 0, closure.asyncBody ? undefined : result.throws, variadic);
    if (depth > 0) callable.storageDepth = depth;
    return expression.generatorStage ? rememberResumeShapes(callable, expression.returnCursorShapes) : callable;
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
    const cursorFacts = cursorBindingFacts(rootCursorFrame, closure?.cursorFrame ?? rootCursorFrame,
      sameFunction ? parent.cursorFacts?.snapshot() : options.cursorInput);
    if (!moduleRoot) scope.cursorFacts = cursorFacts;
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
      useRuntime: (target) => fn.calls.add(target),
      generatorCompletion,
      generatorStages: (generator) => cursorFacts.checkStages(refinementWrites, (step, cursorInput, cursorExit) => {
        step.type = analyzeClosure(step, scope, undefined, undefined, { cursorInput, cursorExit });
        return step.type;
      }, (value) => completedStages.get(value), (exit) => {
        if (!generator.root) completedStages.set(generator, exit);
      }),
      asyncBody: scope.closure?.asyncBody,
      suspendCursorSlots: cursorFacts.clearSlots,
      recordAsyncYield: closure?.asyncYields && ((node) => {
        if (scope.reachesYield) closure.asyncYields.push(node);
      }),
      throwEffect: (type, node) => checkThrowEffect(type, node, catchTarget, escaping, fail),
      read: (node) => read(node, scope),
      hasBinding: (name) => Boolean(lookup(name, scope)),
      callSymbol: (node) => callSymbol(functions, node, fail),
      classMethod: (type, member) => classMethod(functions, type, member, fail),
      runtimeClassLookup: (...args) => runtimeClassLookup(functions, ...args),
      classInstanceLayout: (node) => classInstanceLayout(node, functions, inference, fail),
      readValue: (node, expected) => lookup(node.name, scope)
        ? readType(node, scope, read(node, scope))
        : resolveFunctionValue(node, functions, functionValues, expected) ?? read(node, scope).type,
      call: (node, types, tail, awaited) => resolveCall(node, types, {
        symbols: functions, calls: fn.calls, fail, inference,
        throwEffect: context.throwEffect, awaited,
        registerAsset: (expression, { index, kind }) => {
          const input = expression.args[index];
          if (input.kind !== "string") fail(input, "Packaged asset paths require a string literal");
          (fn.assets ??= []).push({ expression, index, kind, filename: moduleScope.filename, fail });
        },
        findBinding: (identifier) => {
          if (identifier.initializerField === undefined && !lookup(identifier.name, scope)) return undefined;
          const binding = read(identifier, scope);
          return { ...binding, type: readType(identifier, scope, binding) };
        },
        tailOwner: tail && !scope.closure && !result.suppressTail ? fn : undefined,
        deferTail: (expression) => deferredReturns.push(expression),
        accessModuleState,
      }),
      closure: (node, expected, catchTarget) => analyzeClosure(node, scope, expected, catchTarget),
      namespaceMember: (node, expected, writing, check) => readNamespaceMember(node, scope, expected, writing, check),
      superMemberValue: (node, check, expected, writing) => resolveSuperMemberValue(node, check, expected, writing, {
        ...functionValues, symbols: functions,
      }),
      instanceMethodValue: readInstanceMethod,
      memberRefinement: aggregateFacts.read,
      memberCursorShapes: cursorFacts.readMember,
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
    const mergeContinuations = (paths) => {
      keepVisibleRefinements(intersectRefinements(paths.map((path) => path.refinements)));
      aggregateFacts.merge(paths.map((path) => path.fields));
      cursorFacts.merge(paths.map((path) => path.cursors));
    };
    let flow = next;
    for (const statement of body) {
      aggregateFacts.enter(statement);
      cursorFacts.enter(statement, refinementWrites, aggregateEffects);
      const reachable = flow & next;
      scope.reachesYield = reachable && (!sameFunction || parent.reachesYield);
      const statementResult = reachable ? result : { ...result };
      escaping = result.moduleInitializer || scope.closure?.generatorStage ? undefined : statementResult;
      const check = () => visitStatement(statement, statementResult, reachable);
      const fallback = statement.kind === "return" ? returned : next;
      const effect = inference ? inference.check(check, fallback) : check();
      statement.endsBlock = !(effect & next);
      if (reachable && (effect & returned) && options.cursorExit) {
        if (statement.kind === "return") options.cursorExit(statement.value, cursorFacts.snapshot());
        else if (statement.kind !== "if" && statement.kind !== "block") options.cursorExit();
      }
      if (reachable) flow = (flow & ~next) | effect;
    }
    if (flow & next) options.onNext?.({ refinements, fields: aggregateFacts.snapshot(), cursors: cursorFacts.snapshot() });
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
        case "generatorReturn": {
          const type = checkExpression(statement.value, context);
          if (reachable) generatorCompletion.record(type);
          effect = thrown;
          break;
        }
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
            cursorExit: reachable ? options.cursorExit : undefined,
            onNext: reachable ? (path) => mergeContinuations([path]) : undefined,
          });
          break;
        case "if": {
          checkExpression(statement.condition, context);
          const paths = [];
          const branch = (body, truth) => {
            const branchRefinements = refineGuardBranch(statement.condition, truth, refinementWrites);
            return visitBlock(body ?? [], scope, statementResult, {
              branchRefinements,
              aggregateInput: aggregateFacts.snapshot(),
              cursorExit: reachable ? options.cursorExit : undefined,
              onNext: (path) => paths.push(path),
            });
          };
          const yes = branch(statement.consequent, true);
          const no = branch(statement.alternate, false);
          if (reachable) mergeContinuations(paths);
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
          cursorFacts.write(statement.target, statement.value);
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
            if (target === statement.target) {
              rememberCursorBinding(target.binding, statement.value, !reassignedNames?.has(target.name));
              cursorFacts.write(target, statement.value);
            }
          });
          break;
        case "return": {
          if (result.moduleInitializer) fail(statement, "Cannot return from a module initializer");
          const actual = checkReturnExpression(statement.value, context, deferredReturns, inference);
          if (actual) {
            statementResult.type = statementResult.type ? joinTypes([statementResult.type, actual]) : actual;
            if (reachable) statementResult.cursorReturns.push(...cursorCompletionShapes(statement.value));
          }
          effect = returned;
          break;
        }
      }
      return effect;
    }
  }

  const moduleInitializer = fn.name === undefined;
  const result = { moduleInitializer, cursorReturns: [] };
  const flow = visitBlock(fn.body, moduleScope, result, { params: fn.params, moduleRoot: moduleInitializer });
  fn.throws = result.throws;
  fn.returnCursorShapes = distinctCompletionShapes(result.cursorReturns);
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
