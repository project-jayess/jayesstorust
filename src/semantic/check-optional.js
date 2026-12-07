import { checkMember } from "./check-member.js";
import { isFunctionType, isNullableType, isRecordType, nullable, typeName } from "./value-types.js";
import { canPassCallableArgument } from "./callable-argument.js";
import { prepareCallArguments } from "./call-argument-spread.js";
import { restoreGeneratorCallOperands } from "./generator-call-operands.js";

export function checkOptional(expression, check, fail, acceptsArgument = canPassCallableArgument) {
  const receiver = check(expression.receiver);
  if (receiver === "null") return "null";
  const optional = isNullableType(receiver);
  const value = optional ? receiver.inner : receiver;
  let result;
  if (expression.kind === "optionalCall") {
    if (!isFunctionType(value)) fail(expression, "Optional calls require a function or null");
    restoreGeneratorCallOperands(expression);
    prepareCallArguments(expression, check, fail);
    if (expression.args.length !== value.parameters.length) {
      fail(expression, `Optional call expects ${value.parameters.length} arguments, got ${expression.args.length}`);
    }
    for (const [index, arg] of expression.args.entries()) {
      const actual = check(arg);
      const expected = value.parameters[index];
      if (!acceptsArgument(actual, expected)) fail(arg, `Optional call arguments require ${typeName(expected)} values`);
    }
    result = value.result;
  } else {
    const { member } = expression;
    if (!member.subscript && isRecordType(value) && !value.fields.some(([name]) => name === member.name)) {
      member.index = -1;
      member.type = "null";
      result = "null";
    } else {
      result = checkMember(value, member, fail, check);
    }
  }
  expression.presentType = result;
  return optional ? nullable(result) : result;
}
