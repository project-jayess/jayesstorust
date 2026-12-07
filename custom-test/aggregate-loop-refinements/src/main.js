import { print } from "jayess:console";

function maybe(enabled) {
  return enabled ? 0 : null;
}

function fromBreak(enabled) {
  const record = { score: maybe(false) };
  while (true) {
    if (enabled) {
      record.score = 18;
      break;
    }
    record.score = 19;
    break;
  }
  return record.score + 1;
}

function fromTail(enabled) {
  const row = [maybe(false)];
  var passes = 0;
  do {
    passes++;
    if (enabled) {
      row[0] = 22;
      continue;
    }
    row[0] = 24;
  } while (passes < 2);
  return row[0] + 1;
}

function main() {
  const total = fromBreak(true) + fromTail(true);
  if (total !== 42 || fromBreak(false) !== 20 || fromTail(false) !== 25) { return 1; }
  print(total);
  return 42;
}
