import * as actions from "./actions.js";
import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function* total(base) {
  return actions.add(...base, (yield actions.change()) ?? 23);
}

function main() {
  const base = [19];
  const iterator = total(base);
  const first = next(iterator);
  if (first.value !== "argument" || actions.add(19, 23) !== 142) { return 1; }
  base[0] = 99;
  const end = next(iterator);
  const result = completion(iterator, 0);
  if (!end.done || result.value !== 42) { return 2; }
  print(42);
  return 42;
}
