import { delay } from "jayess:async";
import { completion } from "jayess:iterator";

class Base {
  #first = 19;

  async *read(state) {
    try {
      yield (yield await delay(this.#first, 0));
    } finally {
      yield await delay(23, 0);
      state.cleaned = true;
    }
    return state;
  }
}

class Reader extends Base {}

function* tag(state) {
  yield 0;
  return state;
}

async function* collect(cursor, state, useDelegate) {
  yield* [1];
  const aliased = yield* (useDelegate ? tag(state) : [0]);
  if (useDelegate && aliased !== state) { throw "lost synchronous completion"; }
  return yield* (useDelegate ? cursor : tag(state));
}

export async function checkDelegation() {
  const state = { cleaned: false };
  const reader = new Reader();
  const cursor = collect(reader.read(state), state, true);
  if (completion(cursor).done || state.cleaned) { return false; }
  var total = 0;
  var sawNull = false;
  for await (const value of cursor) {
    if (value === null) { sawNull = true; continue; }
    total = total + (value ?? 0);
  }
  return total === 43 && sawNull && state.cleaned && completion(cursor).value === state;
}
