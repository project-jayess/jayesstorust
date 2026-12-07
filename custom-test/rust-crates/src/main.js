import { multiply } from "rust:probe-math";

import { print } from "jayess:console";

function main() {
  const result = probe();
  print(result);
  return result;
}

function probe() {
  return multiply(6, 7);
}
