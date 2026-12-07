import * as array from "jayess:array";
import { isArray as hasArrayType } from "jayess:array";
import { print } from "jayess:console";

function choice(mode) {
  if (mode === 0) { return null; }
  if (mode === 1) { return [19, 23]; }
  return { first: 0, second: 0 };
}

function sum(mode) {
  const value = choice(mode);
  if (value === null) { return 0; }
  if (!hasArrayType(value)) { return value.first + value.second; }
  const [first, second] = value;
  return first + second;
}

function append(vector) {
  array.push(vector, 3);
  return vector;
}

function main() {
  const vector = array.mutable([1, 2]);
  const candidate = sum(0) === 0 ? vector : "other";
  if (!array.isArray(candidate) || array.length(candidate) !== 2) { return 1; }
  if (array.isArray(array.snapshot(vector)) || sum(0) !== 0 || sum(2) !== 0) { return 2; }
  if (!array.isArray(append(vector)) || array.length(vector) !== 3) { return 3; }
  const result = sum(1);
  print(result);
  return result;
}
