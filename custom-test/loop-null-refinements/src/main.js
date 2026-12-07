import { print } from "jayess:console";

function maybe(flag) {
  return flag ? 40 : null;
}

function fillWhile(value) {
  while (value === null) { value = 40; }
  return value + 2;
}

function fillFor(value) {
  for (var n = 0; value === null; n = n + 1) { value = 40; }
  return value + 2;
}

function fillDoWhile(value) {
  do { if (value === null) { value = 40; } } while (value === null);
  return value + 2;
}

function fillWithBreak(value) {
  while (value === null) {
    value = 40;
    break;
  }
  return value + 2;
}

function main() {
  var value = maybe(true);
  var total = 0;
  while (value !== null && value > 0) {
    total = total + value + 2;
    value = null;
  }
  if (total !== 42 || fillWhile(maybe(false)) !== 42) { return 1; }
  if (fillFor(maybe(false)) !== 42 || fillDoWhile(maybe(false)) !== 42) { return 2; }
  if (fillWithBreak(maybe(false)) !== 42 || fillWithBreak(maybe(true)) !== 42) { return 3; }
  print(total);
  return total;
}
