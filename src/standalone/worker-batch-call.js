import { join, mutable, push } from "jayess:array";
import { accept, expect, fail, name, peek, take } from "./cursor.js";
import { value } from "./rust-expression.js";
import { readWorkerArguments, readWorkerEntry } from "./worker-call.js";

export const workerBatchTarget = "runtime::workqueue_runAll";

function readJob(state, read) {
  const syntax = state.syntax;
  const parts = mutable(["{ "]);
  var callback = false;
  var args = false;
  expect(syntax, "{");
  while (!accept(syntax, "}")) {
    const key = peek(syntax).kind === "string" ? take(syntax).text : name(syntax);
    expect(syntax, ":");
    if (key === "callback" && !callback) {
      push(parts, join(["let callback = ", readWorkerEntry(state, read, false), "; "], ""));
      callback = true;
    } else if (key === "args" && !args) {
      push(parts, join(["let input = ", readWorkerArguments(syntax, read), "; "], ""));
      args = true;
    } else { fail(syntax, "Each workqueue job requires one callback and one args field"); }
    if (!accept(syntax, ",")) { expect(syntax, "}"); break; }
  }
  if (!callback || !args) { fail(syntax, "Each workqueue job requires one callback and one args field"); }
  push(parts, "vec![callback, input] }");
  return join(parts, "");
}

export function readWorkerBatch(state, read) {
  const syntax = state.syntax;
  expect(syntax, "[");
  const parts = mutable([workerBatchTarget, "(vec!["]);
  while (!accept(syntax, "]")) {
    push(parts, readJob(state, read));
    push(parts, ", ");
    if (!accept(syntax, ",")) { expect(syntax, "]"); break; }
  }
  accept(syntax, ",");
  expect(syntax, ")");
  push(parts, "])");
  return value(join(parts, ""), "array");
}
