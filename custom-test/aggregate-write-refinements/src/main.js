import { print } from "jayess:console";

function maybe(enabled) {
  return enabled ? 0 : null;
}

function main() {
  const record = { score: maybe(false) };
  record.score = 18;
  record.score = record.score + 1;
  const score = record.score + 0;
  const row = [maybe(false), 5];
  row[0] = 23;
  const total = score + row[0];
  const alias = row;
  alias[0] = null;
  if (row[0] !== null || total !== 42) { return 1; }
  print(total);
  return 42;
}
