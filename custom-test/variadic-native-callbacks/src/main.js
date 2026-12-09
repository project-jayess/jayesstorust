import { join, sort } from "jayess:array";
import { waitSync } from "jayess:async";
import { print } from "jayess:console";
import { range, reduce } from "jayess:iter";
import { trim } from "jayess:string";
import { setTimeout } from "jayess:timers";

function compareItems(...items) {
  return items[0] - items[1];
}

function main() {
  const compare = compareItems;
  if (join(sort([3, 1, 2], compare), ",") !== "1,2,3") { return 1; }
  const add = (...items) => items[0] + items[1];
  if (reduce(range(1, 4, 1), add, 0) !== 6 || add(19, 23, 0) !== 42) { return 2; }

  const label = (first = false, ...items) => trim(items[first ? 0 : 1]);
  const timer = setTimeout(label, 0, [false, " left ", " right "]);
  if (waitSync(timer.done) !== "right" || label(true, " left ", " right ") !== "left") { return 3; }
  print(42);
  return 42;
}
