import { next } from "jayess:iterator";
import { print } from "jayess:console";

function* values() {
  if (true)
    if (false) yield 99;
    else yield 19;
  else yield 98;

  while (false) yield 97;
  for (var index = 0; index < 2; index++) yield index + 10;
  for (const value of [2]) do yield value; while (false);
  if (true);
}

function main() {
  const iterator = values();
  var total = 0;
  for (const expected of [19, 10, 11, 2]) {
    const item = next(iterator);
    if (item.done || item.value !== expected) { return 1; }
    total = total + expected;
  }
  const last = next(iterator);
  if (!last.done || total !== 42) { return 2; }
  print(total);
  return 42;
}
