import { check_rows, polled, rows, shared_rows, state, unit_pair, word, wrapped } from "rust:option-probe";
import { print } from "jayess:console";

function main() {
  if (state(null) !== 0 || state([null]) !== 1 || state([42]) !== 42) { return 1; }
  const missing = word(null);
  const empty = word([null]);
  const text = word(["ready"]);
  if (missing !== null || empty === null || empty[0] !== null) { return 2; }
  if (text === null || text[0] !== "ready") { return 3; }

  const absent = unit_pair(null);
  const pair = unit_pair([[null], null]);
  if (absent !== null || pair === null || pair[0] !== null) { return 4; }
  const present = pair[1];
  if (present === null || present[0] !== null) { return 5; }

  if (!check_rows([null, [null], [19], [23]]) || !check_rows(shared_rows(rows()))) { return 6; }
  if (polled(null) !== 0 || polled([null]) !== 1 || polled([[42]]) !== 42) { return 7; }
  try { state([1.5]); return 8; } catch (error) {
    if (error !== "Rust i16 argument requires a whole number in range") { return 9; }
  }
  const innerMissing = wrapped([null]);
  if (innerMissing === null || innerMissing[0] !== null || state(wrapped([42])) !== 42) { return 10; }
  var total = 0;
  for (const item of rows()) {
    if (item !== null) { total = total + (item[0] ?? 0); }
  }
  print(total);
  return total;
}
