import { arrayType, canForgetCallableStorage, isNullableType, isScalarStorage, joinTypes, recordType, sameType, typeName } from "./value-types.js";
import { checkMember } from "./check-member.js";
import { checkOptional } from "./check-optional.js";
import { checkSceneMarkup } from "./check-scene-markup.js";
import { spreadLiteralLayout } from "./spread-literal-layout.js";
import { prepareCallArguments } from "./call-argument-spread.js";
import { orderingOperators } from "./numeric-operators.js";
import { recordConstructionLayout } from "./record-construction-layout.js";
import { checkGenerator, checkGeneratorBoundary, checkGeneratorFinally, checkGeneratorForEach, checkGeneratorLoop, checkGeneratorTry } from "./check-generator.js";
import { checkGeneratorChoice } from "./check-generator-choice.js";
import { checkGeneratorCallCapture, restoreGeneratorCallOperands } from "./generator-call-operands.js";

const equality = new Set(["==", "!=", "===", "!=="]);

export function checkExpression(expression, context, expected) {
  const recurse = (child) => checkExpression(child, context);
  switch (expression.kind) {
    case "asyncTask":
      expression.type = { kind: "asyncTask", result: recurse(expression.closure).result };
      break;
    case "await": {
      if (!context.asyncBody) context.fail(expression, "Await requires an async function body");
      const task = recurse(expression.operand);
      if (task?.kind !== "asyncTask") context.fail(expression.operand, "Await requires an async task");
      expression.type = task.result;
      break;
    }
    case "caughtMessage":
      expression.type = "string";
      break;
    case "number":
    case "boolean":
    case "string":
    case "null":
      expression.type = expression.kind;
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
        context.tailReturn === expression);
      break;
    case "closure":
      expression.type = context.closure(expression, expected);
      break;
    case "generator":
      expression.type = checkGenerator(expression, recurse, context.fail);
      break;
    case "generatorChoice":
      expression.type = checkGeneratorChoice(expression, recurse, context.fail);
      break;
    case "generatorCallCapture":
      expression.type = checkGeneratorCallCapture(expression, context, recurse);
      break;
    case "generatorTry":
      expression.type = checkGeneratorTry(expression, context, recurse);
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
      expression.type = checkSceneMarkup(expression.parts, recurse, context.fail);
      break;
    case "template":
      for (const part of expression.parts) {
        if (typeof part !== "string" && !isScalarStorage(recurse(part))) {
          context.fail(part, "Template interpolation requires a string, number, boolean, or null");
        }
      }
      expression.type = "string";
      break;
    case "record": {
      const fields = new Map();
      for (const { key, value } of expression.fields) {
        if (fields.has(key.name)) context.fail(key, `Duplicate object field '${key.name}'`);
        fields.set(key.name, recurse(value));
      }
      expression.type = recordType(fields);
      break;
    }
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
    case "conditional":
      recurse(expression.condition);
      expression.type = joinTypes([recurse(expression.consequent), recurse(expression.alternate)]);
      break;
    case "member":
      expression.type = context.namespaceMember(expression)
        ?? checkMember(recurse(expression.object), expression.member, context.fail, recurse);
      expression.memberRefinement = context.memberRefinement?.(expression);
      if (expression.memberRefinement) expression.type = expression.memberRefinement;
      break;
    case "optionalMember":
    case "optionalCall":
      expression.type = checkOptional(expression, recurse, context.fail);
      break;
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
      const right = logical && context.logicalRight ? context.logicalRight(expression) : recurse(expression.right);
      if (expression.operator === "??") {
        expression.type = coalesceType(left, right);
        break;
      }
      if (logical) {
        requireType(right, left, expression, "Logical operand types", context.fail);
        expression.type = left;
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
  return expression.type;
}

export function coalesceType(left, right) {
  if (left === "null") return right;
  return isNullableType(left) ? joinTypes([left.inner, right]) : left;
}

export function requireType(actual, expected, node, subject, fail) {
  if (!sameType(actual, expected) && !canForgetCallableStorage(actual, expected)) {
    fail(node, `${subject} require ${typeName(expected)} values, got ${typeName(actual)}`);
  }
}

