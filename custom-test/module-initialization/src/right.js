import * as counter from "./counter.js";

const second = counter.count;
counter.advance();

export function right() {
  return second;
}
