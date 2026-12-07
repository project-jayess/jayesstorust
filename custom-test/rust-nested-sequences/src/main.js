import { adjust, borrowed, mirror } from "rust:nested-probe";
import { mutable } from "jayess:array";
import { print } from "jayess:console";

function main() {
  const first = [19, 20];
  const values = adjust([first, [], [0]]);
  const copied = borrowed(values);
  first[0] = 100;
  var total = 0;
  var rows = 0;
  for (const row of copied) {
    rows++;
    for (const value of row) { total = total + value; }
  }
  if (rows !== 3 || total !== 42) { return 1; }
  const words = mirror(mutable([["café"], null, ["京都", "ready"]]));
  var count = 0;
  var missing = 0;
  for (const row of words) {
    if (row === null) { missing++; }
    else {
      for (const word of row) {
        if (count === 0 && word !== "café") { return 2; }
        if (count === 1 && word !== "京都") { return 2; }
        if (count === 2 && word !== "ready") { return 2; }
        count++;
      }
    }
  }
  if (missing !== 1 || count !== 3) { return 2; }
  print(total);
  return 42;
}
