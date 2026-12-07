import { borrowed, borrowed_text, message, nested, rows } from "rust:poll-probe";
import { print } from "jayess:console";

function main() {
  const pending = message(null);
  const empty = message([null]);
  const ready = message(["ready"]);
  if (pending !== null || empty === null || empty[0] !== null) { return 1; }
  if (ready === null || ready[0] !== "ready" || borrowed_text(["ready"]) !== 42) { return 2; }
  const saved = borrowed();
  if (saved === null || saved[0] !== "saved") { return 3; }
  saved[0] = "local";
  const fresh = borrowed();
  if (fresh === null || fresh[0] !== "saved") { return 4; }
  if (nested([[42], true]) !== 42 || nested([null, true]) !== 1 || nested(null) !== 0) { return 5; }

  var total = 0;
  var pendingCount = 0;
  var emptyCount = 0;
  for (const row of rows([null, [null], [19], [23]])) {
    if (row === null) { pendingCount++; }
    else {
      const value = row[0];
      if (value === null) { emptyCount++; }
      else { total = total + value; }
    }
  }
  if (total !== 42 || pendingCount !== 1 || emptyCount !== 1) { return 6; }
  try { rows([[1.5]]); return 7; } catch (error) {
    if (error !== "Rust i16 argument requires a whole number in range") { return 8; }
  }
  print(total);
  return total;
}
