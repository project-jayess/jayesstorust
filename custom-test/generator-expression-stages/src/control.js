import { completion, next } from "jayess:iterator";

function* choose(state) {
  try {
    return state.take ? ((yield "left") ?? 19) + ((yield "right") ?? 23) : ((yield "other") ?? 42);
  } finally {
    yield "cleanup";
  }
}

function* loop() {
  var index = 0;
  while (((yield index) ?? index) < 2 && (((yield index + 10) ?? index) < 2)) {
    index++;
    yield index + 20;
  }
  return 42;
}

function* recover() {
  const finishTail = (failed = false) => {
    if (failed) { throw "late failure"; }
    return 23;
  };
  try {
    return true ? ((yield 19) ?? 19) + ((yield "tail") ?? finishTail(true)) : 42;
  } catch (message) {
    yield message;
    return 42;
  } finally {
    yield "cleanup";
  }
}

function finish(iterator, expected) {
  for (const value of expected) {
    const item = next(iterator);
    if (item.done || item.value !== value) { return false; }
  }
  const end = next(iterator);
  const result = completion(iterator, 0);
  return end.done && result.value === 42;
}

export function checkControl() {
  const state = { take: true };
  const iterator = choose(state);
  const first = next(iterator);
  if (first.done || first.value !== "left") { return false; }
  state.take = false;
  return finish(iterator, ["right", "cleanup"])
    && finish(choose(state), ["other", "cleanup"])
    && finish(loop(), [0, 10, 21, 1, 11, 22, 2])
    && finish(recover(), [19, "tail", "late failure", "cleanup"]);
}
