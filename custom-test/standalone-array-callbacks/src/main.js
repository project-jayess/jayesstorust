import { every, filter, find, findIndex, get, map, reduce, snapshot, some } from "jayess:array";
import { print } from "jayess:console";

function changeSource(value, index, items) {
  if (index === 0) { items[1] = 99; }
  return value;
}

function firstMatch(value, index) {
  if (index !== 0) { throw "Search passed its first match"; }
  return value === 12;
}

function main() {
  const items = [12, 20];
  const saved = map(items, changeSource);
  const filtered = filter(saved, (value) => value > 12);
  const found = find(saved, firstMatch);
  const index = findIndex(saved, (value) => value === 20);
  if (items[1] !== 99 || get(filtered, 0) !== 20 || found !== 12 || index !== 1) { return 1; }
  if (!some(saved, (value) => value === 20) || !every(saved, (value) => value < 30)) { return 1; }

  const input = snapshot([19, 22]);
  const values = map(input, (value, position) => value + position);
  const result = reduce(values, (total, value) => total + value, 0);
  print(result);
  return result;
}
