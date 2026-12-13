import { join, mutable, pop, push } from "jayess:array";
import { accept, expect, fail } from "./cursor.js";
import { requireKnownKind } from "./value-kind.js";
import { checkArgumentKind } from "./call-kinds.js";
import { callArguments } from "./emit-call.js";
import { value } from "./rust-expression.js";

export function readArguments(state, target, read, checked = false, track = false) {
  const entries = mutable([{ code: "", spread: false }]);
  pop(entries);
  const items = mutable([value("")]);
  pop(items);
  var count = 0;
  var hasSpread = false;
  while (!accept(state, ")")) {
    const spread = accept(state, "...");
    const item = read();
    if (spread) {
      requireKnownKind(state, item.valueKind, "array", "Call spread");
      hasSpread = true;
    } else { checkArgumentKind(state, target, count, item.valueKind); }
    const incoming = spread ? item.fixedCount : 1;
    count = count < 0 || incoming < 0 ? -1 : count + incoming;
    push(entries, { code: item.code, spread });
    if (track) { push(items, item); }
    if (!accept(state, ",")) { expect(state, ")"); break; }
  }
  if (checked && count >= 0 && (count < target.minimum || (target.maximum >= 0 && count > target.maximum))) {
    fail(state, join(["Unsupported number of arguments to '", target.name, "'"], ""));
  }
  return { code: callArguments(entries, hasSpread), count, hasSpread, items };
}
