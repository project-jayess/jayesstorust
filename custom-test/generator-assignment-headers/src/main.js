import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function* values(state) {
  for (state[(yield "init") ?? "count"] = 0; state.count < 2;
    state[(yield "index") ?? "count"] = (yield "update") ?? (state.count + 1)) {
    try {
      if (state.count === 0) { continue; }
      yield 21;
    } finally {
      yield "cleanup";
    }
  }
  [state.answer] = (yield "pattern") ?? [42];
  return state.answer;
}

function main() {
  const state = { count: 99, answer: 0 };
  const iterator = values(state);
  const expected = ["init", "cleanup", "index", "update", 21, "cleanup", "index", "update", "pattern"];
  for (const value of expected) {
    const item = next(iterator);
    if (item.done || item.value !== value) { return 1; }
  }
  if (state.count !== 2 || state.answer !== 0) { return 2; }
  const end = next(iterator);
  const result = completion(iterator, 0);
  if (!end.done || result.value !== 42 || state.answer !== 42) { return 3; }
  print(42);
  return 42;
}
