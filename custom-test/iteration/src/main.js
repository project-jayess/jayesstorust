import { print } from "jayess:console";

function main() {
  var total = 0;
  const rows = [[5, 2], [0, 0], [11, 2]];
  for (const [count, scale] of rows) {
    if (count === 0) { continue; }
    total = total + count * scale;
  }

  const record = { east: 4, west: 5 };
  for (const key in record) {
    total = total + (record[key] ?? 0);
  }
  for (const character of "🚀") {
    if (character === "🚀") { total++; }
  }

  print(total);
  return total;
}
