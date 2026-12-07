import { print } from "jayess:console";

function* choose(kind) {
  switch (kind) {
    case 0:
      yield 19;
      break;
      yield 99;
    case 1:
      yield "other";
    default:
      yield 23;
  }
  yield 42;
}

function* loop() {
  for (const number of [0, 1, 2]) {
    switch (number) {
      case 0:
        yield 19;
        continue;
      case 1:
        try { break; } finally { yield 23; }
    }
    yield number;
  }
}

function main() {
  var count = 0;
  for (const value of choose(0)) {
    if (count === 0 && value !== 19 || count === 1 && value !== 42) { return 1; }
    count = count + 1;
  }
  if (count !== 2) { return 2; }
  for (const value of choose(1)) {
    if (count === 2 && value !== "other" || count === 3 && value !== 42) { return 3; }
    count = count + 1;
  }
  if (count !== 4) { return 4; }
  for (const value of loop()) {
    if (count === 4 && value !== 19 || count === 5 && value !== 23 ||
        count === 6 && value !== 1 || count === 7 && value !== 2) { return 5; }
    count = count + 1;
  }
  if (count !== 8) { return 6; }
  print(42);
  return 42;
}
