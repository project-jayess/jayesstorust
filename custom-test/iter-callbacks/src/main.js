import { every, filter, find, forEach, map, next, range, reduce, some } from "jayess:iter";
import { print } from "jayess:console";

function* words() {
  yield "first";
  yield "";
  yield "last";
}

function main() {
  var count = 0;
  for (const word of map(words(), (value) => value === "last")) {
    if (word) { count = count + 1; }
  }
  for (const word of filter(words(), (value) => value)) {
    if (word === "") { return 1; }
    count = count + 1;
  }
  const state = { total: 0 };
  forEach(range(0, 4, 1), (value) => { state.total = state.total + value; });
  if (count !== 3 || state.total !== 6 || reduce(range(1, 4, 1), (total, value) => total + value, 0) !== 6) { return 2; }
  const candidates = range(0, 8, 1);
  if (!some(candidates, (value) => value === 2) || next(candidates) !== 3) { return 3; }
  if (every(candidates, (value) => value < 5) || next(candidates) !== 6) { return 4; }
  if (find(candidates, (value) => value === 7) !== 7 || next(candidates) !== null) { return 5; }
  if (!every(candidates, (value) => false) || find(candidates, (value) => true) !== null) { return 6; }
  try {
    map(range(0, 1, 1), (value) => { throw "callback failure"; });
    return 7;
  } catch (message) {
    if (message !== "callback failure") { return 8; }
  }
  print(42);
  return 42;
}
