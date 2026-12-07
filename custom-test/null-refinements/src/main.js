import { print } from "jayess:console";

function maybe(flag) {
  return flag ? 40 : null;
}

function add(value) {
  return value + 2;
}

function score(flag) {
  var value = null;
  value = maybe(flag);
  if (null === value) {
    if (value !== null) { return 1; }
  } else {
    return add(value);
  }
  value = 41;
  if (value !== null) { return value + 1; }
  return 2;
}

function scoreAfterGuard(flag) {
  var value = maybe(flag);
  if (value === null) { return 42; }
  const score = add(value);
  value = maybe(false);
  if (!(value !== null)) { return score; }
  return value + 2;
}

function scoreAfterAssignments(flag) {
  var value = maybe(flag);
  if (flag) { value = value ?? 40; }
  else { value = 40; }
  value = value + 1;
  return value + 1;
}

function scoreWithCompoundGuard(flag) {
  const left = maybe(flag);
  const right = maybe(flag);
  if (left !== null && right !== null && right < 0) { return left + right; }
  if (left === null || right === null || left < 0) { return 42; }
  return left + right - 38;
}

function main() {
  const data = true ? { value: 42 } : null;
  if (data === null) { return 3; }
  else {
    if (data.value !== 42) { return 4; }
  }
  if (score(false) !== 42 || score(true) !== 42) { return 5; }
  if (scoreAfterGuard(false) !== 42 || scoreAfterGuard(true) !== 42) { return 6; }
  if (scoreAfterAssignments(false) !== 42 || scoreAfterAssignments(true) !== 42) { return 7; }
  if (scoreWithCompoundGuard(false) !== 42 || scoreWithCompoundGuard(true) !== 42) { return 8; }
  print(42);
  return 42;
}
