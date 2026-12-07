import * as array from "jayess:array";
import { print } from "jayess:console";

function* values(fixed, vector, sequence) {
  yield* [];
  yield* fixed;
  yield* vector;
  yield* sequence;
}

function* letters(text) {
  yield* text;
}

function main() {
  const fixed = [10, 10];
  const vector = array.mutable([5, 5]);
  const iterator = values(fixed, vector, array.snapshot(vector));
  var sum = 0;
  var index = 0;
  for (const value of iterator) {
    sum = sum + value;
    if (index === 0) { fixed[1] = 12; }
    if (index === 2) { array.push(vector, 100); }
    index = index + 1;
  }
  if (index !== 6 || sum !== 42) { return 1; }
  var count = 0;
  for (const char of letters("é終")) {
    if (char !== (count === 0 ? "é" : "終")) { return 2; }
    count = count + 1;
  }
  if (count !== 2) { return 3; }
  print(sum);
  return sum;
}
