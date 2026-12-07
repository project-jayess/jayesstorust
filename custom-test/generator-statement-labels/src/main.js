import { print } from "jayess:console";

function* values() {
  branch: if (true) {
    yield 10;
    break branch;
    yield 99;
  } else {
    yield 99;
  }
  cleanup: try {
    yield 12;
    break cleanup;
  } finally {
    yield 20;
  }
}

function main() {
  const expected = [10, 12, 20];
  var index = 0;
  var total = 0;
  for (const item of values()) {
    if (index >= 3 || item !== expected[index]) { return 1; }
    total = total + (item ?? 0);
    index++;
  }
  if (index !== 3 || total !== 42) { return 2; }
  print(total);
  return 42;
}
