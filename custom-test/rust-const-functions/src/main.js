import { combine, copy_row, dimensions } from "rust:const-functions";
import { print } from "jayess:console";

function main() {
  const single = copy_row([42]);
  const scores = copy_row([19, 23]);
  const empty = copy_row([]);
  if (single[0] !== 42 || scores[0] + scores[1] !== 42) { return 1; }
  for (const item of empty) { return 1; }

  const [size, sum] = dimensions([[19, 0, 0], [0, 23, 0]]);
  if (size[0] !== 2 || size[1] !== 3 || sum !== 42) { return 2; }

  const [left, right] = combine([[18, 0], [1, 23]]);
  const [only] = combine([[42], null]);
  if (left + right !== 42 || only !== 42) { return 3; }
  print(42);
  return 42;
}
