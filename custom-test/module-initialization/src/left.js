import { advance, count } from "./counter.js";

const first = count;
advance();

export function left() {
  return first;
}
