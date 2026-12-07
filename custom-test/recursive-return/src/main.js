import { print } from "jayess:console";
import { trim } from "jayess:string";

function label(depth) {
  return depth > 0 ? label(depth - 1) : "ready";
}

function record(depth) {
  return depth > 1 ? record(depth - 1) : depth === 1 ? record(0) : { score: 42 };
}

function status(depth, found) {
  if (depth > 0) { return status(depth - 1, found); }
  return found ? null : "missing";
}

function computed(depth) {
  if (depth > 0) {
    const value = computed(depth - 1);
    return trim(value);
  }
  return " ready ";
}

function left(depth) {
  if (depth > 0) {
    const value = right(depth - 1);
    return value;
  }
  return "paired";
}

function right(depth) {
  const value = left(depth);
  return trim(value);
}

function main() {
  const result = record(3);
  if (label(4) !== "ready") { return 1; }
  if (status(3, true) !== null || status(3, false) !== "missing") { return 2; }
  if (computed(3) !== "ready" || left(4) !== "paired") { return 3; }
  print(result.score);
  return result.score;
}
