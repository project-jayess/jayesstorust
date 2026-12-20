import { mutable, pop } from "jayess:array";

export function lexFrame(mode, tag = "", embedded = false) {
  const templates = mutable([{ depth: 1 }]);
  pop(templates);
  return { mode, tag, embedded, braces: 0, templates };
}
