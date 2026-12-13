import { total as sum } from "./total.js";
import * as arithmetic from "./total.js";
import { print } from "jayess:console";

function change(items) {
  items[1] = 99;
  return 2;
}

function make(offset) {
  const saved = offset;
  return () => (value) => sum(value, saved);
}

function main() {
  const handler = { sum };
  const source = [10, 20];
  const result = handler.sum(...source, change(source), ...[10]);
  const absent = null;
  if (sum !== arithmetic.total || sum() !== 0 || source[1] !== 99) { return 1; }
  if (absent?.(change([])) !== null) { return 1; }
  const escaped = make(2)();
  const defaulted = (base = 20, ...amounts) => sum(base, ...amounts);
  if (escaped(40) !== 42 || escaped === make(2)() || defaulted(null, 22) !== 42) { return 1; }
  print(result);
  return result;
}
