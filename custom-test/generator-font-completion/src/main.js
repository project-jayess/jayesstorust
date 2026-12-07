import { createFont, measureText } from "jayess:font";
import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function* load(font) {
  try { return { font: font }; }
  finally { yield 1; }
}

function main() {
  const metrics = { charWidth: 1, charHeight: 1, advance: 21, baseline: 1, lineHeight: 1 };
  const original = createFont("original", { A: ["1"] }, metrics);
  const example = { font: createFont("example", { A: ["1"] }, metrics) };
  const iterator = load(original);
  const first = next(iterator);
  const pending = completion(iterator, example);
  if (first.value !== 1 || pending.done || pending.value !== null) { return 1; }
  next(iterator);
  const done = completion(iterator, example);
  const result = done.value;
  if (!done.done || result === null || result.font !== original || result.font === example.font) { return 2; }
  const size = measureText(result.font, "AA");
  if (size.width !== 42) { return 3; }
  print(size.width);
  return 42;
}
