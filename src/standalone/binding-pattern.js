import { join, mutable, pop, push } from "jayess:array";
import { accept, at, expect, name, string, take } from "./cursor.js";
import { binary } from "./rust-expression.js";
import { quote } from "./rust-text.js";
import { declare, temporary } from "./symbols.js";
import { requireKnownKind } from "./value-kind.js";
import { initializeLocal } from "./emit-local.js";
import { bindingHead, isBindingPattern } from "./binding-head.js";

function localBinding(state, identifier, code, writable, kind = "") {
  const target = declare(state, identifier, writable, kind);
  return initializeLocal(target, code, writable);
}

function withDefault(state, code, read) {
  return accept(state.syntax, "=") ? binary("??", code, read().code) : code;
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
      push(parts, localBinding(state, name(state.syntax), rest, writable, "array"));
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
      push(parts, localBinding(state, name(state.syntax), rest, writable, "record"));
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
  const parts = mutable([join(["let ", target, " = runtime::", check, "(", source, ");\n"], "")]);
  if (array) { arrayBindings(state, target, parts, writable, read); }
  else { recordBindings(state, target, parts, writable, read); }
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
  const source = read();
  requireKnownKind(syntax, source.valueKind, head.kind, "Destructuring declaration");
  expect(syntax, ";");
  return patternBindings(state, head.start, source.code, writable, read);
}
