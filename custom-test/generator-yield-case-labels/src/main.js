import { print } from "jayess:console";
import { completion, next } from "jayess:iterator";

function readSubject(state) {
  state.reads = state.reads + 1;
  return state.subject;
}

function* lastLabel() {
  yield "last test";
  return 3;
}

function* select(state) {
  choice: switch ((yield "subject") ?? readSubject(state)) {
    case 0: yield "first literal";
    default: yield "default";
    case (yield "string test") ?? "2": yield "string";
    case 5: yield "middle literal";
    case state.skip ?? ((yield "number test") ?? 2):
      try { break choice; } finally { yield "cleanup"; }
    case (yield* lastLabel()) ?? 3: yield "three";
    case 9: yield "last literal";
  }
  return 42;
}

function verify(subject, skip, expected) {
  const state = { subject, skip, reads: 0 };
  const iterator = select(state);
  for (const value of expected) {
    const item = next(iterator);
    if (item.done || item.value !== value) { return false; }
    if (value === "string test") { state.subject = 9; }
  }
  const end = next(iterator);
  const final = completion(iterator, 0);
  return end.done && final.value === 42 && state.reads === 1;
}

function main() {
  if (!verify(0, null, ["subject", "first literal"])) { return 1; }
  if (!verify(2, null, ["subject", "string test", "number test", "cleanup"])) { return 2; }
  if (!verify(5, null, ["subject", "string test", "middle literal"])) { return 3; }
  if (!verify(2, 2, ["subject", "string test", "cleanup"])) { return 4; }
  if (!verify(7, null, ["subject", "string test", "number test", "last test", "default"])) { return 5; }
  print(42);
  return 42;
}
