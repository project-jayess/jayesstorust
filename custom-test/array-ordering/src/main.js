import { includes, indexOf, join, mutable, push, sort } from "jayess:array";
import { print } from "jayess:console";

function separator(items) {
  push(items, false);
  return "/";
}

function stableCopy() {
  const first = { score: 19, name: "first" };
  const second = { score: 19, name: "second" };
  const last = { score: 23, name: "last" };
  const extra = { score: 0, name: "extra" };
  const original = mutable([last, first, second]);
  var added = false;
  const sorted = sort(original, (left, right) => {
    if (!added) {
      push(original, extra);
      added = true;
    }
    return left.score - right.score;
  });
  if (indexOf(sorted, first) !== 0 || indexOf(sorted, second) !== 1 || indexOf(sorted, last) !== 2) { return false; }
  return indexOf(original, last) === 0 && includes(original, extra) && !includes(sorted, extra);
}

function main() {
  const numbers = sort([2, "2", 10, false, null]);
  if (join(numbers) !== "10,2,2,false,null" || indexOf(numbers, 2) !== 1 || indexOf(numbers, "2") !== 2) { return 1; }
  const items = mutable([42, true, null]);
  if (join(items, separator(items)) !== "42/true/null/false" || join(sort([])) !== "") { return 2; }
  if (!stableCopy()) { return 3; }
  print(42);
  return 42;
}
