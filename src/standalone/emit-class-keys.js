import { join, length, mutable, pop, push } from "jayess:array";
import { startsWith } from "jayess:string";
import { cursor, expect } from "./cursor.js";
import { reserveClassSlot } from "./class-layout.js";
import { expression } from "./expression.js";
import { quote } from "./rust-text.js";
import { blockReader } from "./statement.js";
import { scope } from "./symbols.js";
import { requireKnownKind } from "./value-kind.js";

export function emitClassKey(member) {
  return member.computed < 0 ? join(["runtime::ClassKey::Named(", quote(member.key), ")"], "")
    : join(["runtime::ClassKey::Computed(", member.offset, ")"], "");
}

export function emitClassKeys(module, members, declaration, aliases, analysis, layout) {
  const keys = mutable(["vec!["]);
  for (const member of declaration.items) {
    if (member.computed >= 0) {
      const state = scope(cursor(module.tokens, module.filename, member.computed, module.path), members, aliases, analysis);
      const key = expression(state, 0, blockReader(state));
      expect(state.syntax, "]");
      requireKnownKind(cursor(module.tokens, module.filename, member.computed), key.valueKind, "string", "Computed class name");
      const choices = mutable([""]);
      pop(choices);
      for (const name of key.choices) {
        reserveClassSlot(analysis.layouts, layout, module, member, name, false, length(key.choices) === 1);
        push(choices, quote(name));
      }
      push(keys, join(["(", member.offset, ", ", key.code, ", &[", join(choices, ", "), "]), "], ""));
    } else if (member.kind !== "block") {
      reserveClassSlot(analysis.layouts, layout, module, member, member.key, startsWith(member.key, "#"), true);
    }
  }
  push(keys, "]");
  return join(keys, "");
}
