import { isArray } from "jayess:array";
import { waitSync } from "jayess:async";
import { print } from "jayess:console";

function source(valid) {
  return valid ? [19, 23] : "missing";
}

function checked(payload) {
  if (isArray(payload)) { return payload; }
  throw "missing scores";
}

function find(depth, payload) {
  return depth > 0 ? relay(depth - 1, payload) : checked(payload);
}

function relay(depth, payload) {
  const previous = find(depth, payload);
  return previous;
}

function recover(depth, payload) {
  if (depth === 0) { throw payload; }
  try {
    const previous = recover(depth - 1, payload);
    return previous;
  } catch (reason) {
    if (!isArray(reason)) { throw reason; }
    return reason;
  }
}

async function total(depth, payload) {
  if (depth === 0) { throw payload; }
  try {
    const previous = await total(depth - 1, payload);
    return previous;
  } catch (reason) {
    if (!isArray(reason)) { throw reason; }
    return reason[0] + reason[1];
  }
}

function main() {
  const scores = find(2, source(true));
  if (scores[0] + scores[1] !== 42 || recover(2, scores) !== scores) { return 1; }
  const result = waitSync(total(2, scores));
  print(result);
  return result;
}
