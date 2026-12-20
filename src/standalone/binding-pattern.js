import { join, mutable, pop, push } from "jayess:array";
import { accept, at, expect, name, string, take } from "./cursor.js";
import { binary } from "./rust-expression.js";
import { quote } from "./rust-text.js";
import { declare, temporary } from "./symbols.js";
import { requireKnownKind } from "./value-kind.js";
import { initializeLocal, localOwnerName } from "./emit-local.js";
import { bindingHead, isBindingPattern } from "./binding-head.js";
import { inProducerCode, retainedExpression } from "./expression-ownership.js";

function localBinding(state, identifier, code, writable, kind = "") {
  const target = declare(state, identifier, writable, kind);
  return initializeLocal(target, code, writable, inProducerCode(state));
}

function withDefault(state, code, read) {
  const mark = state.suspensions;
  const initial = accept(state.syntax, "=") ? binary("??", code, read().code) : code;
  return retainedExpression(state, mark, initial, false);
}

function bind(state, code, writable, read) {
  const syntax = state.syntax;
  if (!isBindingPattern(syntax)) {
    const identifier = name(syntax);
    return localBinding(state, identifier, withDefault(state, code, read), writable);
  }
  const head = bindingHead(syntax);
  const source = withDefault(state, code, read);
  return patternBindings(state, head.start, source, writable, read);
}

function arrayBindings(state, target, parts, writable, read) {
  var index = 0;
  while (!accept(state.syntax, "]")) {
    if (accept(state.syntax, ",")) { index = index + 1; continue; }
    if (accept(state.syntax, "...")) {
      const rest = join(["runtime::array_rest(&", target, ", ", index, ")"], "");
      push(parts, localBinding(state, name(state.syntax), retainedExpression(state, state.suspensions, rest, false), writable, "array"));
      expect(state.syntax, "]");
      return;
    }
    const slot = join(["runtime::array_slot(&", target, ", ", index, ")"], "");
    push(parts, bind(state, slot, writable, read));
    index = index + 1;
    if (!accept(state.syntax, ",")) { expect(state.syntax, "]"); return; }
  }
}

function recordBindings(state, target, parts, writable, read) {
  const keys = mutable([""]);
  pop(keys);
  while (!accept(state.syntax, "}")) {
    if (accept(state.syntax, "...")) {
      const rest = join(["runtime::record_rest(&", target, ", &[", join(keys, ", "), "])"], "");
      push(parts, localBinding(state, name(state.syntax), retainedExpression(state, state.suspensions, rest, false), writable, "record"));
      expect(state.syntax, "}");
      return;
    }
    const computed = accept(state.syntax, "[");
    const key = computed ? string(state.syntax) : name(state.syntax);
    if (computed) { expect(state.syntax, "]"); }
    const quotedKey = quote(key);
    const slot = join(["runtime::record_slot(&", target, ", ", quotedKey, ")"], "");
    push(keys, quotedKey);
    if (computed || at(state.syntax, ":")) {
      expect(state.syntax, ":");
      push(parts, bind(state, slot, writable, read));
    } else {
      push(parts, localBinding(state, key, withDefault(state, slot, read), writable));
    }
    if (!accept(state.syntax, ",")) { expect(state.syntax, "}"); return; }
  }
}

function emitBindings(state, source, writable, read) {
  const target = temporary(state);
  const array = take(state.syntax).text === "[";
  const check = array ? "bind_array" : "bind_record";
  const checkedSource = join(["runtime::", check, "(", source, ")"], "");
  const tracked = inProducerCode(state);
  const parts = mutable([initializeLocal(target, checkedSource, false, tracked)]);
  if (array) { arrayBindings(state, target, parts, writable, read); }
  else { recordBindings(state, target, parts, writable, read); }
  if (tracked) { push(parts, join(["drop(", localOwnerName(target), ");\n"], "")); }
  push(parts, join(["drop(", target, ");\n"], ""));
  return join(parts, "");
}

export function patternBindings(state, start, source, writable, read) {
  const end = state.syntax.index;
  state.syntax.index = start;
  const output = emitBindings(state, source, writable, read);
  state.syntax.index = end;
  return output;
}

export function patternDeclaration(state, head, writable, read) {
  const syntax = state.syntax;
  expect(syntax, "=");
  const mark = state.suspensions;
  const source = read();
  requireKnownKind(syntax, source.valueKind, head.kind, "Destructuring declaration");
  expect(syntax, ";");
  return patternBindings(state, head.start, retainedExpression(state, mark, source.code, false), writable, read);
}
