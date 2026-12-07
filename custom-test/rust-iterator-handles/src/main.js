import { concrete_array, concrete_rows, indexed, lazy, static_lines, static_scores, values } from "rust:iterator-probe";
import { print } from "jayess:console";
import { next } from "jayess:iterator";

function drain(iterator) {
  var total = 0;
  for (const item of iterator) { total = total + (item ?? 0); }
  return total;
}

function main() {
  const iterator = values();
  const alias = iterator;
  if (alias !== iterator || alias === values()) { return 1; }
  var result = 0;
  for (const value of iterator) {
    if (value === null || value !== 19) { return 2; }
    result = value + drain(alias);
    break;
  }
  if (result !== 42 || drain(iterator) !== 0) { return 3; }
  const pulled = next(values());
  if (pulled.done || pulled.value !== 19) { return 5; }
  for (const text of lazy()) {
    if (text !== "é") { return 4; }
    break;
  }
  if (drain(concrete_array()) !== 42) { return 6; }
  var sum = 0;
  for (const [label, score] of concrete_rows()) {
    if (label !== "é" && label !== "終") { return 7; }
    sum = sum + score;
  }
  if (sum !== 42) { return 8; }
  var index = 0;
  sum = 0;
  const expected = ["é", "終"];
  for (const [position, [label, score]] of indexed()) {
    if (position !== index || index >= 2 || label !== expected[index]) { return 9; }
    index++;
    sum = sum + score;
  }
  if (index !== 2 || sum !== 42) { return 10; }
  index = 0;
  for (const label of static_lines()) {
    if (index >= 2 || label !== expected[index]) { return 11; }
    index++;
  }
  const scores = static_scores();
  const first = next(scores);
  if (index !== 2 || first.value !== 19 || drain(scores) !== 23) { return 12; }
  print(result);
  return result;
}
