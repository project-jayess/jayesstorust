import { truthTest } from "./emit-truth-test.js";
import { storedFields } from "../ast/aggregate-fields.js";
import { stringLiteral } from "./value-types.js";
import { emitSceneMarkup } from "./emit-scene-markup.js";
import { emitTemplateLiteral } from "./emit-template-literal.js";
import { emitCall } from "./emit-call.js";
import { emitNumeric } from "./emit-numeric.js";
import { isSharedType } from "../semantic/value-types.js";
import { emitClosure } from "./emit-entry.js";
import { readStatic } from "./emit-module-state.js";
import { emitAggregate } from "./emit-object.js";
import { emitMemberRead } from "./emit-member-read.js";
import { emitSpreadLiteral } from "./emit-spread-literal.js";
import { emitRecordConstruction } from "./emit-record-construction.js";
import { emitCoalesce, emitEquality } from "./emit-nullable.js";
import { convertValue, tryConvertValue } from "./emit-union.js";
import { emitOptional } from "./emit-optional.js";
import { emitGenerator } from "./emit-generator.js";
import { emitGeneratorChoice } from "./emit-generator-choice.js";
import { emitGeneratorValueChain } from "./emit-generator-value-chain.js";
import { emitGeneratorTry } from "./emit-generator-try.js";
import { emitGeneratorFinally } from "./emit-generator-finally.js";
import { emitGeneratorLoop } from "./emit-generator-loop.js";
import { emitGeneratorForEach } from "./emit-generator-for-each.js";
import { emitGeneratorBoundary } from "./emit-generator-boundary.js";
import { emitAsyncTask, emitAsyncWait } from "./emit-async-task.js";

export function bindingName(identifier) {
  return `_jayess_${identifier.binding.id}`;
}

export function readBinding(identifier, move = false) {
  const value = readStorage(identifier, move);
  if (identifier.refinement === "null") return `{ let _ = ${value}; () }`;
  if (identifier.refinement) return `${tryConvertValue(value, identifier.binding.type, identifier.refinement)}.unwrap()`;
  return value;
}

function readStorage(identifier, move) {
  const name = bindingName(identifier);
  const { cell, type } = identifier.binding;
  if (identifier.binding.staticName) return readStatic(identifier.binding);
  if (cell) {
    const read = isSharedType(type) ? `${name}.borrow().clone()` : `*${name}.borrow()`;
    return `{ let value = ${read}; value }`;
  }
  return (!move || identifier.captured) && isSharedType(type) ? `${name}.clone()` : name;
}

export function emitCondition(expression) {
  return truthTest(expression.type, emitExpression(expression));
}

export function emitExpression(expression, grouped = true) {
  const wrap = (code) => grouped ? `(${code})` : code;
  switch (expression.kind) {
    case "asyncTask":
      return `{ let body = ${emitClosure(expression.closure)}; ${emitAsyncTask("body()")} }`;
    case "await":
      return emitAsyncWait(emitExpression(expression.operand, false), "await");
    case "number":
      return `${expression.value.toExponential()}_f64`;
    case "boolean":
      return String(expression.value);
    case "null":
      return "()";
    case "argument":
      return `_jayess_arg_${expression.index}`;
    case "iterationValue":
      return `_jayess_iteration_value_${expression.offset}`;
    case "string":
      return stringLiteral(expression.value);
    case "caughtMessage":
      return "_jayess_caught";
    case "sceneMarkup":
      return emitSceneMarkup(expression.parts, emitExpression);
    case "template":
      return emitTemplateLiteral(expression.parts, emitExpression);
    case "identifier":
      if (expression.functionValue) return `${expression.functionValue.rustPath}_value()`;
      return readBinding(expression);
    case "closure":
      return emitClosure(expression);
    case "generator":
      return emitGenerator(expression, emitExpression);
    case "generatorChoice":
      return emitGeneratorChoice(expression, emitExpression);
    case "generatorValueChain":
      return emitGeneratorValueChain(expression, emitExpression);
    case "generatorCallCapture":
      return expression.value ? emitExpression(expression.value, grouped) : "()";
    case "generatorTry":
      return emitGeneratorTry(expression, emitExpression);
    case "generatorFinally":
      return emitGeneratorFinally(expression, emitExpression);
    case "generatorLoop":
      return emitGeneratorLoop(expression, emitExpression);
    case "generatorForEach":
      return emitGeneratorForEach(expression, emitExpression);
    case "generatorBoundary":
      return emitGeneratorBoundary(expression, emitExpression);
    case "record":
      return emitAggregate(storedFields(expression).map(({ value }) => emitExpression(value, false)));
    case "array":
      return emitAggregate(expression.elements.map((value) => emitExpression(value, false)));
    case "spreadArray":
      return emitSpreadLiteral(expression, emitExpression);
    case "recordConstruction":
      return emitRecordConstruction(expression, emitExpression);
    case "member": {
      if (expression.staticBinding) return readStatic(expression.staticBinding);
      const field = emitMemberRead(expression, emitExpression(expression.object), expression.object.type, expression.type, emitExpression);
      return expression.memberRefinement
        ? `${tryConvertValue(field, expression.member.type, expression.memberRefinement)}.unwrap()` : field;
    }
    case "optionalMember":
    case "optionalCall":
      return emitOptional(expression, emitExpression);
    case "conditional": {
      const branch = (node) => convertValue(emitExpression(node, false), node.type, expression.type);
      return `(if ${emitCondition(expression.condition)} { ${branch(expression.consequent)} } else { ${branch(expression.alternate)} })`;
    }
    case "call":
      return emitCall(expression, emitExpression, readBinding);
    case "unary":
      if (expression.operator === "!") return wrap(`!${emitCondition(expression.operand)}`);
      if (expression.operator === "+") return emitExpression(expression.operand, grouped);
      return wrap(`-${emitExpression(expression.operand)}`);
    case "binary": {
      const left = emitExpression(expression.left);
      const right = emitExpression(expression.right);
      if (expression.operator === "**") return emitNumeric("math.pow", [left, right]);
      if (expression.operator === "??") return emitCoalesce(left, right, expression.left.type, expression.right.type, expression.type);
      if (expression.operator === "&&" || expression.operator === "||") {
        const condition = truthTest(expression.left.type, "value");
        const yes = expression.operator === "&&" ? right : "value";
        const no = expression.operator === "&&" ? "value" : right;
        return `{ let value = ${left}; if ${condition} { ${yes} } else { ${no} } }`;
      }
      if (["==", "!=", "===", "!=="].includes(expression.operator)) {
        const equal = emitEquality(left, right, expression.left.type, expression.right.type);
        return expression.operator.startsWith("!") ? `!(${equal})` : equal;
      }
      const operand = left.startsWith("{") ? `(${left})` : left;
      return wrap(`${operand} ${expression.operator} ${right}`);
    }
    default:
      throw new TypeError(`Unsupported expression kind: ${expression.kind}`);
  }
}

