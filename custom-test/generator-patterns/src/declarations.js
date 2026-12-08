import { join } from "jayess:array";
import { completion, next } from "jayess:iterator";
import { keys } from "jayess:object";

function input(state, bag) {
  state.reads = state.reads + 1;
  return { base: 19, bag, list: [9, 8, 7] };
}

function pick(state) {
  state.keys = state.keys + 1;
  return "selected";
}

function* unpack(state, bag) {
  const {
    base,
    bag: { [(yield "key") ?? pick(state)]: score = (yield "default") ?? base, fixed, ...rest },
    list: [head = (yield "unused") ?? 0, , ...tail]
  } = (yield "source") ?? input(state, bag);
  if (fixed !== 4 || head !== 9 || tail[0] !== 7 || join(keys(rest), "|") !== "other") {
    throw "wrong remaining entries";
  }
  return score + (rest.other ?? 0);
}

export function checkDeclarations() {
  const state = { reads: 0, keys: 0 };
  const bag = { selected: null, fixed: 4, other: 0 };
  const it = unpack(state, bag);
  const source = next(it);
  if (source.done || source.value !== "source" || state.reads !== 0) { return false; }
  const key = next(it);
  if (key.done || key.value !== "key" || state.reads !== 1 || state.keys !== 0) { return false; }
  const fallback = next(it);
  if (fallback.done || fallback.value !== "default" || state.keys !== 1) { return false; }
  bag.other = 23;
  const end = next(it);
  const result = completion(it, 0);
  return end.done && result.value === 42 && state.reads === 1 && state.keys === 1;
}
