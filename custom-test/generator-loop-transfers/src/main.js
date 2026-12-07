import { print } from "jayess:console";

function* values() {
  for (var index = 0; index < 4; index++) {
    if (index === 0) { continue; }
    for (const item of [10, 99]) {
      yield item;
      break;
    }
    try {
      if (index === 2) { break; }
      continue;
    } catch (message) {
      yield 99;
    } finally {
      yield 10;
    }
  }
  yield 2;
}

function main() {
  var sum = 0;
  var count = 0;
  for (const item of values()) {
    sum = sum + (item ?? 0);
    count = count + 1;
  }
  if (count !== 5 || sum !== 42) { return 1; }
  print(sum);
  return sum;
}
