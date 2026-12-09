import { fixed, queue, report, samples } from "rust:fallible-collections";
import { print } from "jayess:console";
import { get } from "jayess:object";

function checkedTotal(scores) {
  const expected = [19, 23];
  var index = 0;
  var total = 0;
  for (const value of scores) {
    if (index >= 2 || value !== expected[index]) { return 0; }
    index++;
    total = total + value;
  }
  return index === 2 ? total : 0;
}

function main() {
  const values = report("café", false);
  if (get(values, "empty") !== null) { return 1; }
  const reading = get(values, "reading");
  if (reading === null) { return 2; }
  const [label, score] = reading;
  if (label !== "café") { return 3; }

  const outcomes = [{ ok: [score], err: null }, { ok: [23], err: null }];
  const scores = queue(outcomes);
  if (checkedTotal(samples()) !== 42) { return 4; }
  const [first, second] = fixed(outcomes);
  if (first !== 19 || second !== 23) { return 5; }
  try { report("invalid", true); return 6; } catch (message) {
    if (message !== "invalid reading") { return 7; }
  }

  const total = checkedTotal(scores);
  print(total);
  return total;
}
