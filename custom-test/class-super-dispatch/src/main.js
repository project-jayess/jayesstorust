import { print } from "jayess:console";
import { next } from "jayess:iterator";
import { Derived } from "./derived.js";

function main() {
  const instance = new Derived();
  if (instance.choose("score", 19) !== 42 || instance.choose("text", 0) !== "text") { return 1; }
  if (Derived.choose("rank", 23) !== 42 || Derived.choose("bonus", 22) !== 42) { return 2; }
  try {
    Derived.choose("blocked", 0);
    return 3;
  } catch (message) {
    if (message !== "Base class has no public method 'blocked'") { return 4; }
  }
  const state = { key: "score", reads: 0 };
  const cursor = instance.suspend(state);
  if (next(cursor).value !== 5 || state.reads !== 1) { return 5; }
  state.key = "text";
  if (next(cursor).value !== 42 || state.reads !== 1 || !next(cursor).done) { return 6; }
  print(42);
  return 42;
}
