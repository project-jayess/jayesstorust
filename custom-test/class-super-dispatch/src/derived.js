import { Base } from "./base.js";

function select(state) {
  state.reads = state.reads + 1;
  return state.key;
}

export class Derived extends Base {
  points = 23;
  static points = 99;

  choose(key, value) {
    return super[key](...[value]);
  }

  static choose(key, value) {
    return super[key](value);
  }

  *suspend(state) {
    const result = super[select(state)]((yield 5) ?? 19);
    yield result;
  }
}
