import { arrayType, asyncIteratorType, canForgetStorageSafety, canWidenStorageDepth, isNullableType, isScalarStorage, joinTypes, sameAsyncIteratorLayout, sameCallableTaskLayout, sameIteratorElement, sameTaskSignature, sameType, taskType, typeName } from "./value-types.js";
import { checkMemberRead } from "./member-read-layout.js";
import { checkRecord } from "./check-record.js";
import { checkOptional } from "./check-optional.js";
import { checkSceneMarkup } from "./check-scene-markup.js";
import { checkSceneListener } from "./check-scene-listener.js";
import { spreadLiteralLayout } from "./spread-literal-layout.js";
import { prepareCallArguments } from "./call-argument-spread.js";
import { orderingOperators } from "./numeric-operators.js";
import { recordConstructionLayout } from "./record-construction-layout.js";
import { checkGenerator, checkGeneratorBoundary, checkGeneratorFinally, checkGeneratorForEach, checkGeneratorLoop, checkGeneratorTry } from "./check-generator.js";
import { checkGeneratorChoice, checkGeneratorValueChain } from "./check-generator-choice.js";
import { checkGeneratorBindingCapture, restoreGeneratorCallOperands } from "./generator-call-operands.js";
import { checkDelegatedGeneratorValue } from "./generator-completion-analysis.js";
import { checkClassFieldInitialization } from "./class-instance-layout.js";
import { checkClassKeyValidation } from "./class-key-validation.js";
import { immutableKeySource } from "../ast/runtime-class-key-source.js";
import { checkInitializerMethodResult, initializerReceiverType } from "./class-initializer-receiver.js";
import { checkAsyncYield } from "./async-generator-types.js";
import { projectVariadicCallback } from "./native-callback-projection.js";

const equality = new Set(["==", "!=", "===", "!=="]);

export function checkExpression(expression, context, expected) {
  const recurse = (child) => checkExpression(child, context);
  switch (expression.kind) {
    case "asyncTask": {
      const { result, storageSafe } = recurse(expression.closure);
      expression.type = taskType(result, expression.closure.rejection, storageSafe);
      break;
    }
    case "asyncGenerator": {
      const { result } = recurse(expression.closure);
      expression.type = asyncIteratorType(expression.closure.yieldType, result, expression.closure.rejection);
      break;
    }
    case "asyncYield":
      expression.type = checkAsyncYield(expression, recurse, context);
      break;
    case "await": {
      if (!context.asyncBody && !expression.moduleAwait) {
        context.fail(expression, "Await requires an async function body or module initialization");
      }
      const task = checkExpression(expression.operand, { ...context, awaited: expression.operand });
      if (task?.kind !== "asyncTask") context.fail(expression.operand, "Await requires an async task");
      context.throwEffect(task.rejection, expression);
      expression.type = task.result;
      break;
    }
    case "caughtMessage":
      expression.type ??= "string";
      break;
    case "number":
    case "boolean":
    case "string":
      expression.type = expression.kind;
      break;
    case "null":
      if (expression.readsInput && expression.saved) recurse(expression.saved);
      expression.type = expression.readsInput ? "generatorResumePayload" : "null";
      break;
    case "argument":
    case "spreadSlot":
    case "iterationValue":
      break;
    case "identifier":
      expression.type = context.readValue(expression, expected);
      break;
    case "call":
      restoreGeneratorCallOperands(expression);
      prepareCallArguments(expression, recurse, context.fail);
      expression.type = context.call(expression, (arg, type) => checkExpression(arg, context, type),
        context.tailReturn === expression, context.awaited === expression);
      if (expression.initializerMethodCall && expression.methodReceiver && expression.type !== undefined) {
        checkInitializerMethodResult(expression, context.fail);
      }
      context.throwEffect(expression.throws, expression);
      if (expression.target?.intrinsic === "async.waitSync") context.throwEffect(expression.args[0].type.rejection, expression);
      break;
    case "closure":
      expression.type = context.closure(expression, expected);
      break;
    case "generator": {
      const check = () => checkGenerator(expression, context);
      expression.type = expression.root ? context.generatorCompletion.root(expression, check) : check();
      break;
    }
    case "generatorDelegatedValue":
      expression.type = checkDelegatedGeneratorValue(expression, recurse);
      break;
    case "generatorChoice":
      expression.type = checkGeneratorChoice(expression, recurse, context.fail);
      break;
    case "generatorValueChain":
      expression.type = checkGeneratorValueChain(expression, recurse);
      break;
    case "generatorBindingCapture":
      expression.type = checkGeneratorBindingCapture(expression, context, recurse);
      break;
    case "generatorTry":
      expression.type = checkGeneratorTry(expression, context);
      break;
    case "generatorFinally":
      expression.type = checkGeneratorFinally(expression, recurse);
      break;
    case "generatorLoop":
      expression.type = checkGeneratorLoop(expression, recurse);
      break;
    case "generatorForEach":
      expression.type = checkGeneratorForEach(expression, context, recurse);
      break;
    case "generatorBoundary":
      expression.type = checkGeneratorBoundary(expression, recurse, context.fail);
      break;
    case "sceneMarkup":
      expression.type = checkSceneMarkup(expression.parts, recurse, context.fail, context.useRuntime);
      break;
    case "sceneListener":
      expression.type = checkSceneListener(expression.callback, (node, type) => checkExpression(node, context, type), context.fail);
      break;
    case "template":
      for (const part of expression.parts) {
        if (typeof part !== "string" && !isScalarStorage(recurse(part))) {
          context.fail(part, "Template interpolation requires a string, number, boolean, or null");
        }
      }
      expression.type = "string";
      break;
    case "record":
      expression.type = checkRecord(expression, recurse, context.fail);
      break;
    case "classInstance":
      expression.type = context.classInstanceLayout(expression);
      break;
    case "classInitializerReceiver":
      expression.type = initializerReceiverType(expression, recurse);
      break;
    case "classFieldInitialization":
      expression.type = checkClassFieldInitialization(expression, recurse, context.fail);
      break;
    case "classKeyValue":
      requireType(recurse(expression.value), "string", expression, "Computed class keys", context.fail);
      expression.binding.binding.keySource = immutableKeySource(expression.value);
      expression.type = "string";
      break;
    case "classKeyValidation":
      expression.type = checkClassKeyValidation(expression, context.fail);
      break;
    case "array":
      expression.type = arrayType(expression.elements.map((element, index) =>
        checkExpression(element, context, expected?.kind === "array" ? expected.fields[index]?.[1] : undefined)));
      break;
    case "spreadArray":
      expression.layout = spreadLiteralLayout(expression, (value, index) =>
        checkExpression(value, context, expected?.kind === "array" ? expected.fields[index]?.[1] : undefined), context.fail);
      expression.type = expression.layout.type;
      break;
    case "recordConstruction":
      expression.layout = recordConstructionLayout(expression, recurse, context.fail);
      expression.type = expression.layout.type;
      break;
    case "conditional": {
      recurse(expression.condition);
      const checkArm = (value) => checkExpression(value, context, expected?.allowParameterPrefix ? expected : undefined);
      const arm = (value, truth) => context.withGuard
        ? context.withGuard(expression.condition, truth, () => checkArm(value)) : checkArm(value);
      expression.type = joinTypes([arm(expression.consequent, true), arm(expression.alternate, false)]);
      break;
    }
    case "member": {
      const writing = context.writtenMember === expression;
      if (expression.member.computedSuper) {
        expression.type = context.superMemberValue(expression, recurse, expected, writing);
        break;
      }
      expression.type = context.namespaceMember(expression, expected, writing, recurse);
      if (expression.type === undefined) {
        const receiver = recurse(expression.object);
        expression.type = context.instanceMethodValue(expression, receiver, expected, writing, recurse)
          ?? checkMemberRead(expression, receiver, recurse, context.fail);
      }
      expression.memberRefinement = context.memberRefinement?.(expression);
      if (expression.memberRefinement) expression.type = expression.memberRefinement;
      if (!writing) expression.cursorShapes = context.memberCursorShapes?.(expression);
      break;
    }
    case "optionalMember":
    case "optionalCall": {
      const methodType = isNullableType(expected) ? expected.inner : expected;
      expression.type = checkOptional(expression, recurse, context.fail, {
        methodValue: (receiver) => context.instanceMethodValue(expression, receiver, methodType, false, recurse),
      });
      context.throwEffect(expression.throws, expression);
      break;
    }
    case "unary": {
      const operand = recurse(expression.operand);
      if (expression.operator !== "!") {
        requireType(operand, "number", expression, "Unary arithmetic", context.fail);
      }
      expression.type = expression.operator === "!" ? "boolean" : "number";
      break;
    }
    case "binary": {
      const left = recurse(expression.left);
      const logical = expression.operator === "&&" || expression.operator === "||";
      const right = logical && context.withGuard
        ? context.withGuard(expression.left, expression.operator === "&&", () => recurse(expression.right))
        : recurse(expression.right);
      if (expression.operator === "??") {
        expression.type = coalesceType(left, right);
        break;
      }
      if (logical) {
        expression.type = logicalOperandType(left, right, expression, context.fail);
        break;
      }
      if (!equality.has(expression.operator)) {
        requireType(left, "number", expression, "Operator operands", context.fail);
        requireType(right, "number", expression, "Operator operands", context.fail);
      }
      expression.type = equality.has(expression.operator) || orderingOperators.has(expression.operator) ? "boolean" : "number";
      break;
    }
    default:
      throw new TypeError(`Unsupported expression kind: ${expression.kind}`);
  }
  if (expected?.kind === "function" && !expected.variadic && expression.type?.variadic) {
    expression.type = projectVariadicCallback(expression, expected, context.fail);
  }
  return expression.type;
}

export function coalesceType(left, right) {
  if (left === "null") return right;
  return isNullableType(left) ? joinTypes([left.inner, right]) : left;
}

export function logicalOperandType(left, right, node, fail) {
  if (sameIteratorElement(left, right) || sameAsyncIteratorLayout(left, right) ||
      sameTaskSignature(left, right) || sameCallableTaskLayout(left, right)) {
    return joinTypes([left, right]);
  }
  requireType(right, left, node, "Logical operand types", fail);
  return left;
}

export function requireType(actual, expected, node, subject, fail) {
  if (!sameType(actual, expected) && !canForgetStorageSafety(actual, expected) && !canWidenStorageDepth(actual, expected)) {
    fail(node, `${subject} require ${typeName(expected)} values, got ${typeName(actual)}`);
  }
}

