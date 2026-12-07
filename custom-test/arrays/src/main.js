import { print } from "jayess:console";

function main() {
  const result = probe();
  print(result);
  return result;
}

function probe() {
  const entries = makeEntries();
  const alias = entries;
  const counter = alias[0];
  entries[1] = entries[1] + 1;
  const empty = [];
  if (!empty && alias[3] === null && entries === alias) {
    return counter(1) + alias[1];
  }
  return 0;
}

function makeEntries() {
  var value = 19;
  return [function(step) {
    value = value + step;
    return value;
  }, 21];
}
