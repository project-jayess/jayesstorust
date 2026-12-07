import { rustOptionInner } from "./rust-option-type.js";
import { rustIntoIteratorItem } from "./rust-into-iterator-type.js";
import { splitRustTypeList } from "./rust-tuple-types.js";
import { rustTypeBoundaries } from "./rust-type-boundaries.js";

const predicate = { shared: true, item: (result, item) => result === "bool" ? item : undefined };
const adapters = new Map([
  ["Map", { item: (result) => result }],
  ["FilterMap", { item: rustOptionInner }],
  ["MapWhile", { item: rustOptionInner }],
  ["Filter", predicate], ["TakeWhile", predicate], ["SkipWhile", predicate],
  ["Inspect", { shared: true, item: (result, item) => result === "()" ? item : undefined }],
]);

function readFunctionPointer(type) {
  const start = /^fn\s*\(/u.exec(type)?.[0].length;
  if (start === undefined) return undefined;
  const tail = type.slice(start);
  for (const { 0: token, index } of rustTypeBoundaries(tail)) {
    if (token !== ")") continue;
    const parameters = splitRustTypeList(tail.slice(0, index));
    const resultText = tail.slice(index + 1).trim();
    const result = resultText ? /^->\s*(.+)$/u.exec(resultText)?.[1] : "()";
    if (parameters?.length !== 1 || !result) return undefined;
    const parameter = parameters[0].replace(/^(?:r#)?[A-Za-z_]\w*\s*:(?!:)\s*/u, "");
    return { parameter, result };
  }
}

export function rustIteratorCallbackItem(name, fields, readItem) {
  const flatMap = name === "FlatMap";
  const adapter = adapters.get(name);
  if ((!adapter && !flatMap) || fields.length !== (flatMap ? 3 : 2)) return undefined;
  const item = readItem(fields[0]);
  const callback = readFunctionPointer(fields.at(-1));
  if (!item || !callback) return undefined;
  const expected = adapter?.shared ? `&${item}` : item;
  const elided = expected.includes("&mut ") ? expected : expected.replace(/&'static /gu, "&");
  if (callback.parameter !== expected && callback.parameter !== elided) return undefined;
  if (flatMap) {
    if (callback.result !== fields[1]) return undefined;
    return rustIntoIteratorItem(callback.result, readItem);
  }
  return adapter.item(callback.result, item);
}
