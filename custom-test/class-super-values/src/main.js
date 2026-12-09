import { print } from "jayess:console";
import { next } from "jayess:iterator";
import { Base, Operations } from "./base.js";

function select(state) {
  state.reads = state.reads + 1;
  return state.key;
}

class Derived extends Base {
  points = 23;
  static score = 0;

  pick(key) {
    return super[key];
  }

  static find(key) {
    return super[key];
  }

  *saved(state) {
    const selected = super[select(state)];
    yield 19;
    yield selected?.(19) ?? 0;
  }
}

class DerivedOperations extends Operations {
  static pick(key) {
    return super[key];
  }
}

function main() {
  const record = new Derived();
  const saved = record.pick("add");
  if (saved?.(19) !== 42 || record.pick("subtract")?.(19) !== 4) { return 1; }
  if (record.pick("missing") !== null || Derived.find("missing") !== null) { return 2; }
  if (Derived.find("score") !== 19 || Derived.find("published") !== false) { return 3; }
  Base.score = 23;
  if (Derived.find("score") !== 23) { return 4; }
  const offset = DerivedOperations.pick("offset");
  if (offset?.(23) !== 42) { return 5; }
  const state = { key: "add", reads: 0 };
  const cursor = record.saved(state);
  if (next(cursor).value !== 19 || state.reads !== 1) { return 6; }
  state.key = "subtract";
  if (next(cursor).value !== 42 || state.reads !== 1) { return 7; }
  print(42);
  return 42;
}
