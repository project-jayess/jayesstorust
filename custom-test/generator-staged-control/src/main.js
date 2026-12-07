import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function mark(state, digit, value) {
  state.trace = state.trace * 10 + digit;
  return value;
}

function* control(state) {
  for (var index = mark(state, 1, 0) + ((yield "init") ?? 0); index < 1;
    index = mark(state, 2, index) + ((yield "update") ?? 1)) {
    try {
      if (mark(state, 3, index) === ((yield "test") ?? 0)) { continue; }
      throw "test chose the wrong path";
    } finally {
      yield "cleanup";
    }
  }
  try {
    throw `${mark(state, 4, "error")}${(yield "throw") ?? "!"}`;
  } catch (message) {
    if (message !== "error!") { throw message; }
  }
  return 42;
}

function main() {
  const state = { trace: 0 };
  const iterator = control(state);
  for (const value of ["init", "test", "cleanup", "update", "throw"]) {
    const item = next(iterator);
    if (item.done || item.value !== value) { return 1; }
  }
  const end = next(iterator);
  const result = completion(iterator);
  if (!end.done || result.value !== 42 || state.trace !== 1324) { return 2; }
  print(42);
  return 42;
}
