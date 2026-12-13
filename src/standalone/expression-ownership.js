import { join } from "jayess:array";

export function suspendExpression(state) {
  state.suspensions = state.suspensions + 1;
}

function canScope(state, mark) {
  return (state.asynchronous || state.generating) && state.suspensions === mark;
}

export function retainedExpression(state, mark, code) {
  if (!canScope(state, mark)) { return code; }
  return join(["runtime::scoped_call(|| ", code, ")"], "");
}

export function discardedExpression(state, mark, code) {
  const discard = join(["drop(", code, ");"], "");
  if (!canScope(state, mark)) { return join([discard, "\n"], ""); }
  return join(["drop(runtime::scoped_call(|| { ", discard, " V::Null }));\n"], "");
}

export function conditionExpression(state, mark, code) {
  const test = join(["runtime::truthy(&", code, ")"], "");
  if (!canScope(state, mark)) { return test; }
  return join(["runtime::truthy(&runtime::scoped_call(|| V::Bool(", test, ")))"], "");
}
