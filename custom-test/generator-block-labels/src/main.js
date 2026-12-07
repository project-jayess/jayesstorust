import { print } from "jayess:console";

function* values() {
  outer: {
    inner: {
      try {
        yield 10;
        break outer;
      } finally {
        yield 12;
      }
      yield 99;
    }
    yield 99;
  }
  while (true) {
    block: {
      yield 20;
      break;
    }
    yield 99;
  }
}

function main() {
  const expected = [10, 12, 20];
  var index = 0;
  var total = 0;
  for (const value of values()) {
    if (index >= 3 || value !== expected[index]) { return 1; }
    total = total + (value ?? 0);
    index++;
  }
  if (index !== 3 || total !== 42) { return 2; }
  print(total);
  return 42;
}
