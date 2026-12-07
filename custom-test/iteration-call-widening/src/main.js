import { print } from "jayess:console";

function first(values) {
  for (const value of values) {
    const result = value;
    return result;
  }
  return null;
}

function firstKey(value) {
  for (const key in value) { return key; }
  return null;
}

function main() {
  const values = ["ready", false];
  var result = 42;
  result = first(values);
  if (result !== "ready") { return 1; }
  result = first("é");
  if (result !== "é") { return 2; }
  result = firstKey({ label: 1 });
  if (result !== "label") { return 3; }
  result = first([]);
  if (result !== null) { return 4; }
  print(42);
  return 42;
}
