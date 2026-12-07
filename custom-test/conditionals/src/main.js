import { print } from "jayess:console";

function main() {
  const result = probe();
  print(result);
  return result;
}

function probe() {
  return sumTo(8) + 6;
}

function sumTo(value) {
  const exact = false !== 0;
  if (!exact) {
    return 0;
  } else if (value <= 0) {
    return 0;
  } else {
    return value + sumTo(value - 1);
  }
}
