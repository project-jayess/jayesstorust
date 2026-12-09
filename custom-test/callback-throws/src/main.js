import { isArray, map, sort } from "jayess:array";
import { waitSync } from "jayess:async";
import { print } from "jayess:console";
import { forEach, range } from "jayess:iter";
import { next } from "jayess:iterator";

function transform(error, state) {
  return map([19, 23, 42], (value) => {
    state.visits = state.visits + 1;
    if (value === 23) { throw error; }
    return value;
  });
}

function* traverse(cursor, error) {
  try {
    forEach(cursor, (value) => { if (value === 2) { throw error; } });
  } catch (reason) {
    if (isArray(reason) && reason === error) { yield reason[0]; }
  }
}

async function order(error) {
  return sort([23, 19], (left, right) => {
    if (left !== right) { throw error; }
    return 0;
  });
}

function main() {
  const error = [19, 23];
  const state = { visits: 0 };
  try { transform(error, state); return 1; }
  catch (reason) {
    if (!isArray(reason) || reason !== error || state.visits !== 2) { return 2; }
  }
  const cursor = range(1, 4, 1);
  if (next(traverse(cursor, error)).value !== 19 || next(cursor).value !== 3) { return 3; }
  try { waitSync(order(error)); return 4; }
  catch (reason) {
    if (!isArray(reason) || reason !== error) { return 5; }
  }
  print(42);
  return 42;
}
