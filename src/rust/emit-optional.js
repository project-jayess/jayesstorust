import { isNullableType } from "../semantic/value-types.js";
import { readDynamicIndex, readField } from "./emit-object.js";
import { convertValue } from "./emit-union.js";
import { emitCallArguments } from "./emit-call-arguments.js";

export function emitOptional(expression, emitExpression) {
  const receiver = emitExpression(expression.receiver, false);
  const receiverType = expression.receiver.type;
  if (receiverType === "null") return `{ let _ = ${receiver}; () }`;

  const name = "_jayess_optional";
  const { member } = expression;
  const callable = isNullableType(receiverType) ? receiverType.inner : receiverType;
  const access = expression.kind === "optionalCall"
    ? emitCallArguments(expression, emitExpression, (emitArgument) =>
      `${name}(${expression.args.map((arg, index) =>
        convertValue(emitArgument(arg, false), arg.type, callable.parameters[index])).join(", ")})`)
    : member.dynamicFields
      ? readDynamicIndex(name, emitExpression(member.subscript, false), member)
      : readField(name, member);
  if (!isNullableType(receiverType)) return `{ let ${name} = ${receiver}; ${access} }`;
  const present = convertValue(access, expression.presentType, expression.type);
  const missing = convertValue("()", "null", expression.type);
  return `(match ${receiver} { Some(${name}) => ${present}, None => ${missing} })`;
}
