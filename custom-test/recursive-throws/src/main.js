import { isArray } from "jayess:array";
import { waitSync } from "jayess:async";
import { print } from "jayess:console";

function descend(depth, scores) {
  if (depth === 0) { throw scores; }
  try { return descend(depth - 1, scores); }
  catch (reason) {
    if (isArray(reason) && reason === scores) { return reason[0] + reason[1]; }
    return 0;
  }
}

function start(depth) {
  if (depth < 0) { return 0; }
  if (depth === 0) { throw [42]; }
  return relay(depth - 1);
}

function relay(depth) {
  try { return start(depth); }
  catch (reason) {
    if (isArray(reason)) { throw reason[0]; }
    return 0;
  }
}

async function load(depth, scores) {
  if (depth < 0) { return 0; }
  if (depth === 0) { throw scores; }
  return await recover(depth - 1, scores);
}

async function recover(depth, scores) {
  try { return await load(depth, scores); }
  catch (reason) {
    if (isArray(reason)) { return reason[0] + reason[1]; }
    return 0;
  }
}

function checkRelay() {
  try { start(1); return false; }
  catch (reason) { return reason === 42; }
}

function main() {
  const scores = [19, 23];
  if (descend(2, scores) !== 42 || !checkRelay()) { return 1; }
  if (waitSync(load(1, scores)) !== 42) { return 2; }
  print(42);
  return 42;
}
