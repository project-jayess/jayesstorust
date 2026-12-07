import { print } from "jayess:console";

function override() {
  try { return "discarded"; }
  finally { return 42; }
}

function preserve(state) {
  try { return 42; }
  finally { state.count = state.count + 1; }
}

function main() {
  const state = { count: 0 };
  try { state.count = 1; } finally { state.count = state.count + 1; }
  if (state.count !== 2 || preserve(state) !== 42 || state.count !== 3 || override() !== 42) { return 1; }
  try {
    try { throw "start"; }
    catch (message) { throw message; }
    finally { state.count = state.count + 1; }
  } catch (message) {
    if (message !== "start" || state.count !== 4) { return 2; }
  }
  try {
    try { throw "original"; } finally { throw "replacement"; }
  } catch (message) {
    if (message !== "replacement") { return 3; }
  }
  print(42);
  return 42;
}
