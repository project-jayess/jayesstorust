import { classLookupInputs, classLookupMatch, classReceiver, missingClassMember } from "./emit-class-lookup.js";
import { emitBoundMethod } from "./emit-callable.js";
import { readField, writeField } from "./emit-object.js";
import { readStatic, writeStatic } from "./emit-module-state.js";
import { convertValue } from "./emit-union.js";
import { checkedFieldWrite } from "./emit-dynamic-assignment.js";

export function emitRuntimeClassRead(node, receiver, type, emit) {
  const { matches } = node.runtimeClassValue;
  const setup = classLookupInputs(receiver, node.member, emit);
  const read = ({ type: actual, slot, staticBinding, boundMethod, functionValue }) => {
    const value = slot ? readField(classReceiver, slot) : staticBinding ? readStatic(staticBinding)
      : boundMethod ? emitBoundMethod(boundMethod, classReceiver, actual) : `${functionValue.rustPath}_value()`;
    return convertValue(value, actual, type);
  };
  const dispatch = classLookupMatch(matches, read, convertValue("()", "null", type));
  return `{ ${setup} ${dispatch} }`;
}

export function emitRuntimeClassWrite(node, value, emit) {
  const { receiver, matches } = node.runtimeClassValue;
  const setup = classLookupInputs(receiver ? emit(node.object, false) : undefined, node.member, emit);
  const actual = node.assignmentConversion.actual;
  const write = ({ type, slot, staticBinding }) => checkedFieldWrite("assigned", actual, type, (code) =>
    slot ? writeField(classReceiver, slot, code) : writeStatic(staticBinding, code));
  const dispatch = classLookupMatch(matches, write, missingClassMember());
  return `{ ${setup} let assigned = ${value}; ${dispatch} }`;
}
