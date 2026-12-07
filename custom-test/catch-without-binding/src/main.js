import { print } from "jayess:console";

function* recover() {
  try {
    yield 12;
    throw "generator failure";
  } catch {
    yield 20;
  } finally {
    yield 9;
  }
}

function main() {
  var total = 0;
  try {
    throw "ordinary failure";
  } catch {
    total = 1;
  }
  for (const value of recover()) {
    total = total + value;
  }
  if (total !== 42) { return 1; }
  print(total);
  return 0;
}
