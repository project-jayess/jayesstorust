import { emitCallArguments } from "./emit-call-arguments.js";
import { emitThrow } from "./exception-payload.js";
import { convertValue } from "./emit-union.js";
import { quotedString } from "./value-types.js";
import { emitBoundMethod } from "./emit-callable.js";
import { readStatic } from "./emit-module-state.js";
import { readClassKey, requireClassKey } from "./emit-class-key.js";

export function emitSuperDispatch(call, emit, readBinding) {
  const receiver = call.methodReceiver ? `let _jayess_super_receiver = ${readBinding(call.callee)};` : "";
  const key = emit(call.callee.member.subscript, false);
  const dispatch = emitCallArguments(call, emit, (emitArgument) => {
    const values = call.args.map((arg) => emitArgument(arg, false));
    if (call.methodReceiver) values.unshift("_jayess_super_receiver");
    const argumentsList = values.join(", ");
    const cases = call.superTargets.map(([name, target, selection]) => {
      const result = `${target.rustPath}(${argumentsList})`;
      return `${quotedString(name)} => ${requireClassKey(selection, convertValue(result, target.returnType, call.type))},`;
    });
    const missing = emitThrow('format!("Base class has no public method \'{}\'", _jayess_super_key)');
    return `match _jayess_super_key.as_ref() { ${cases.join(" ")} _ => { ${missing} } }`;
  }, true);
  return `{ ${receiver} let _jayess_super_key = ${key}; ${dispatch} }`;
}

export function emitSuperMemberValue(expression, emit) {
  const { object, member, superValues, type } = expression;
  const receiver = member.superOwnerId ? `let _jayess_super_receiver = ${emit(object, false)};` : "";
  const key = emit(member.subscript, false);
  const arms = superValues.map(({ name, selection, type: actual, boundMethod, functionValue, staticBinding }) => {
    const value = boundMethod ? emitBoundMethod(boundMethod, "_jayess_super_receiver", actual)
      : functionValue ? `${functionValue.rustPath}_value()` : readStatic(staticBinding);
    return `${quotedString(name)} => ${readClassKey(selection, value, actual, type)},`;
  });
  const missing = convertValue("()", "null", type);
  return `{ ${receiver} let _jayess_super_key = ${key};
    match _jayess_super_key.as_ref() { ${arms.join(" ")} _ => ${missing} } }`;
}
