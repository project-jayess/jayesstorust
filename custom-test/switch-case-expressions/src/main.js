import { print } from "jayess:console";
import { completion, next } from "jayess:iterator";

function subject(state) {
  state.trace = `${state.trace}S`;
  return state.value;
}

function candidate(state, name, value) {
  state.trace = `${state.trace}${name}`;
  state.value = 99;
  return value;
}

function select(state) {
  switch (subject(state)) {
    default: return -1;
    case candidate(state, "a", "2"): return -2;
    case candidate(state, "b", 1): return -3;
    case candidate(state, "c", 2): return 19;
    case candidate(state, "d", 2): return -4;
  }
}

function* selectLater(state) {
  switch (subject(state)) {
    default: return -1;
    case candidate(state, "a", "2"): return -2;
    case (yield "hold") ?? candidate(state, "b", 1): return -3;
    case candidate(state, "c", 2):
      try { return 23; } finally { yield "cleanup"; }
    case candidate(state, "d", 2): return -4;
  }
}

function main() {
  const state = { trace: "", value: 2 };
  const first = select(state);
  if (first !== 19 || state.trace !== "Sabc") { return 1; }

  state.trace = "";
  state.value = 2;
  const cursor = selectLater(state);
  const holding = next(cursor);
  if (holding.value !== "hold" || state.trace !== "Sa") { return 2; }
  const cleanup = next(cursor);
  if (cleanup.value !== "cleanup" || state.trace !== "Sabc") { return 3; }
  const end = next(cursor);
  if (!end.done) { return 4; }
  const finished = completion(cursor, 0);
  const total = first + (finished.value ?? 0);
  print(total);
  return total;
}
