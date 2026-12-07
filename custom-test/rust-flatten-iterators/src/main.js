import { borrowed_rows, expanded, expansions, flattened } from "rust:flatten-iterators";
import { print } from "jayess:console";
import { next } from "jayess:iterator";

function main() {
  const rows = flattened();
  const alias = rows;
  const first = next(rows);
  if (first.done || first.value !== 19) { return 1; }
  var remaining = 0;
  for (const value of alias) {
    remaining = remaining + value;
  }
  const end = next(rows);
  if (remaining !== 23 || !end.done) { return 2; }

  const mapped = expanded();
  if (expansions() !== 0) { return 3; }
  const firstValue = next(mapped);
  if (firstValue.done || firstValue.value !== 19 || expansions() !== 1) { return 4; }
  const firstPadding = next(mapped);
  if (firstPadding.done || firstPadding.value !== 0 || expansions() !== 1) { return 5; }
  const secondValue = next(mapped);
  if (secondValue.done || secondValue.value !== 23 || expansions() !== 2) { return 6; }
  const secondPadding = next(mapped);
  const mappedEnd = next(mapped);
  if (secondPadding.done || secondPadding.value !== 0 || !mappedEnd.done) { return 7; }

  var sum = 0;
  for (const value of borrowed_rows()) {
    sum = sum + value;
  }
  if (sum !== 42) { return 8; }
  print(sum);
  return sum;
}
