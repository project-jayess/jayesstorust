import { join } from "jayess:array";

export function suspendExpression(state) {
  state.suspensions = state.suspensions + 1;
}

export function inProducerCode(state) {
  return state.asynchronous || state.generating;
}

export function retainedExpression(state, mark, code, observed = true) {
  if (!inProducerCode(state)) { return code; }
  if (state.suspensions !== mark) {
    return join(["runtime::scoped_future(async { ", code, " }, ", observed ? "true" : "false", ").await"], "");
  }
  return join([observed ? "runtime::scoped_call(|| " : "runtime::scoped_binding(|| ", code, ")"], "");
}

export function discardedExpression(state, mark, code) {
  return scopedStatement(state, mark, join(["drop(", code, ");\n"], ""));
}

export function scopedStatement(state, mark, code) {
  if (!inProducerCode(state)) { return code; }
  const body = join(["{ ", code, " V::Null }"], "");
  return join(["drop(", retainedExpression(state, mark, body), ");\n"], "");
}

export function conditionExpression(state, mark, code) {
  const test = join(["runtime::truthy(&", code, ")"], "");
  if (!inProducerCode(state)) { return test; }
  const body = retainedExpression(state, mark, join(["V::Bool(", test, ")"], ""));
  return join(["runtime::truthy(&", body, ")"], "");
}
