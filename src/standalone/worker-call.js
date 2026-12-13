import { join, push } from "jayess:array";
import { startsWith } from "jayess:string";
import { accept, expect, peek } from "./cursor.js";
import { failAt } from "./diagnostic.js";
import { value } from "./rust-expression.js";
import { requireKnownKind } from "./value-kind.js";

export function isWorkerSpawn(target) {
  return target === "runtime::thread_spawn" || target === "runtime::async_spawn" || target === "runtime::workqueue_run";
}

export function readWorkerEntry(state, read, background) {
  const syntax = state.syntax;
  const token = peek(syntax);
  const named = read();
  if (!startsWith(named.callTarget, "jayess_fn_")) {
    failAt(syntax.filename, token.line, token.column, "Worker entry requires a named Jayess function");
  }
  push(state.workers.uses, { target: named.callTarget, background,
    filename: syntax.filename, line: token.line, column: token.column });
  return named.code;
}

export function readWorkerArguments(syntax, read) {
  const args = read();
  requireKnownKind(syntax, args.valueKind, "array", "Worker arguments");
  return args.code;
}

export function readWorkerCall(state, target, read) {
  const syntax = state.syntax;
  const named = readWorkerEntry(state, read, target.target === "runtime::async_spawn");
  expect(syntax, ",");
  const args = readWorkerArguments(syntax, read);
  accept(syntax, ",");
  expect(syntax, ")");
  return value(join([target.target, "(vec![", named, ", ", args, "])"], ""), target.types.result);
}
