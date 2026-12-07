import { calculate } from "./public.js";

import { print } from "jayess:console";

function main() {
  const result = probe();
  print(result);
  return result;
}

function probe() {
  return calculate(6, 7);
}
