import { join, mutable, push } from "jayess:array";
import { returnStatement } from "./control-boundary.js";
import { targetTransfer } from "./transfer-scope.js";

function protect(body, asynchronous) {
  return join([asynchronous ? "runtime::jayess_catch_future(async {\n" : "runtime::protect(|| {\n",
    body, "runtime::Flow::Next\n})", asynchronous ? ".await" : ""], "");
}

function recover(handler, asynchronous) {
  if (handler === "") { return ""; }
  return join(["pending = match pending {\n",
    "Err(payload) => match runtime::caught(payload) {\n",
    "Ok(caught) => ", protect(handler, asynchronous), ",\n",
    "Err(payload) => Err(payload),\n},\nresult => result,\n};\n"], "");
}

function finalize(cleanup, asynchronous) {
  if (cleanup === "") { return ""; }
  return join(["let cleanup = ", protect(cleanup, asynchronous), ";\n",
    "if !matches!(cleanup, Ok(runtime::Flow::Next)) { pending = cleanup; }\n"], "");
}

function replay(state) {
  const arms = mutable(["Ok(runtime::Flow::Next) => (),\n",
    "Ok(runtime::Flow::Return(value)) => { ", returnStatement(state, "value"), " },\n",
    "Err(payload) => std::panic::resume_unwind(payload),\n"]);
  var position = 0;
  for (const target of state.targets) {
    push(arms, join(["Ok(runtime::Flow::Break(", target.id, ")) => { ",
      targetTransfer(state, target, position, "break"), " },\n"], ""));
    if (target.iteration) {
      push(arms, join(["Ok(runtime::Flow::Continue(", target.id, ")) => { ",
        targetTransfer(state, target, position, "continue"), " },\n"], ""));
    }
    position = position + 1;
  }
  push(arms, "_ => unreachable!(\"Invalid Jayess control transfer\"),\n");
  return join(arms, "");
}

export function emitProtected(state, body, handler, cleanup) {
  const asynchronous = state.asynchronous || state.generating;
  return join(["{\nlet mut pending = ", protect(body, asynchronous), ";\n", recover(handler, asynchronous),
    finalize(cleanup, asynchronous),
    "match pending {\n", replay(state), "}\n}\n"], "");
}
