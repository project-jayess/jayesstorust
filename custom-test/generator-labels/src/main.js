import { print } from "jayess:console";

function* values() {
  restart: outer: for (var index = 0; index < 3; index++) {
    while (true) {
      try {
        yield 10 + index;
        if (index === 0) { continue restart; }
        break outer;
      } finally {
        yield 10;
      }
    }
  }
  choice: switch (true) {
    case true:
      while (true) {
        yield 1;
        break choice;
      }
      yield 99;
  }
}

function main() {
  const expected = [10, 10, 11, 10, 1];
  var count = 0;
  var total = 0;
  for (const value of values()) {
    if (count >= 5 || value !== expected[count]) { return 1; }
    total = total + (value ?? 0);
    count++;
  }
  if (count !== 5 || total !== 42) { return 2; }
  print(total);
  return 42;
}
