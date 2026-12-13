import { totals, labels, borrowed } from "rust:collections";
import { includes } from "jayess:string";
import { print } from "jayess:console";

function main() {
  var sum = 0;
  for (const row of totals([[19, 1], [1, 21]])) { sum = sum + row; }
  for (const empty of totals(null)) { return 1; }
  const [prefix, extra] = labels("é", [null, "ready"]);
  if (prefix !== "é" || extra !== "ready") { return 2; }
  for (const word of borrowed("copied")) {
    if (word !== "copied") { return 3; }
  }
  try {
    totals([[1]]);
    return 4;
  } catch (message) {
    if (!includes(message, "requires 2 elements")) { return 5; }
  }
  print(sum);
  return sum;
}
