import { print } from "jayess:console";

function* scores(rows) {
  for (const [score] of rows) {
    yield function () { return score; };
  }
}

function* keys(record) {
  for (const key in record) { yield key; }
}

function main() {
  const iterator = scores([[19], [23]]);
  var sum = 0;
  for (const read of iterator) { sum = sum + read(); break; }
  if (sum !== 19) { return 1; }
  for (const read of iterator) { sum = sum + read(); }
  var count = 0;
  for (const key of keys({ first: 1, second: 2 })) {
    if (key !== (count === 0 ? "first" : "second")) { return 2; }
    count = count + 1;
  }
  if (count !== 2 || sum !== 42) { return 3; }
  print(sum);
  return sum;
}
