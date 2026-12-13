import { join } from "jayess:array";
import { fail } from "./cursor.js";

export function requireKnownKind(state, actual, expected, subject) {
  if (actual !== "" && expected !== "" && actual !== expected) {
    fail(state, join([subject, " requires ", expected, " values, got ", actual], ""));
  }
}

export function mergedKind(left, right) {
  return left === right ? left : "";
}

export function binaryKind(state, op, left, right) {
  if (op === "??") { return left === "null" ? right : left; }
  if (op === "&&" || op === "||") {
    requireKnownKind(state, right, left, "Logical expression");
    return mergedKind(left, right);
  }
  if (op === "===" || op === "!==" || op === "==" || op === "!=") { return "boolean"; }
  requireKnownKind(state, left, "number", "Arithmetic or comparison");
  requireKnownKind(state, right, "number", "Arithmetic or comparison");
  return op === "<" || op === "<=" || op === ">" || op === ">=" ? "boolean" : "number";
}
