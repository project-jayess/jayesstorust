import { print } from "jayess:console";

function main() {
  const result = probe();
  print(result);
  return result;
}

function probe() {
  return total(6, 7);
}

function total(value, count) {
  value = value * count;
  return value;
}
