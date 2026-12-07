export { left } from "./left.js";
import { right } from "./right.js";
import { left } from "./left.js";
import { count } from "./counter.js";

import { print } from "jayess:console";

function main() {
  const result = probe();
  print(result);
  return result;
}

function probe() {
  return left() + 10 * right() + count + 18;
}
