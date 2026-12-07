import { print } from "jayess:console";

function maybe(enabled) {
  return enabled ? 0 : null;
}

function score(enabled) {
  const record = { score: maybe(false) };
  record.score = 18;
  if (enabled) {
    record.score = record.score + 1;
  } else {
    record.score = record.score + 2;
  }
  {
    record.score = record.score + 1;
  }
  return record.score;
}

function points(enabled) {
  const row = [maybe(false)];
  if (enabled) {
    row[0] = 22;
  } else {
    return 0;
  }
  return row[0] + 0;
}

function main() {
  const total = score(true) + points(true);
  if (total !== 42 || score(false) !== 21 || points(false) !== 0) { return 1; }
  print(total);
  return 42;
}
