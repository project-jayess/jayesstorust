import { isNullableType } from "../semantic/value-types.js";
import { emitMemberRead } from "./emit-member-read.js";
import { convertValue } from "./emit-union.js";
import { emitCallArguments } from "./emit-call-arguments.js";
import { emitCallableArguments } from "./emit-callable-arguments.js";
import { emitBoundMethod } from "./emit-callable.js";
import { readClassKey } from "./emit-class-key.js";
import { emitRuntimeClassRead } from "./emit-runtime-class-values.js";

export function emitOptional(expression, emitExpression) {
  const receiver = emitExpression(expression.receiver, false);
  const receiverType = expression.receiver.type;
  if (receiverType === "null") return `{ let _ = ${receiver}; () }`;

  const name = "_jayess_optional";
  const valueType = isNullableType(receiverType) ? receiverType.inner : receiverType;
  const access = expression.kind === "optionalCall"
    ? emitCallArguments(expression, emitExpression, (emitArgument) =>
      `${name}(${emitCallableArguments(expression.args, valueType, emitArgument)})`)
    : expression.runtimeClassValue ? emitRuntimeClassRead(expression, name, expression.presentType, emitExpression)
    : expression.boundMethod ? readClassKey(expression.classKey,
      emitBoundMethod(expression.boundMethod, name, expression.classKey?.valueType ?? expression.presentType),
      expression.classKey?.valueType ?? expression.presentType, expression.presentType)
    : emitMemberRead(expression, name, valueType, expression.presentType, (node) => emitExpression(node, false));
  if (!isNullableType(receiverType)) return `{ let ${name} = ${receiver}; ${access} }`;
  const present = convertValue(access, expression.presentType, expression.type);
  const missing = convertValue("()", "null", expression.type);
  return `(match ${receiver} { Some(${name}) => ${present}, None => ${missing} })`;
}
