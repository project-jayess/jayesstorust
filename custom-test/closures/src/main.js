import { print } from "jayess:console";

function main() {
  const result = probe();
  print(result);
  return result;
}

function probe() {
  const first = makeCounter(20);
  const alias = first;
  return alias(1) + first(0);
}

function makeCounter(total) {
  const label = "counter";
  return function(step) {
    const update = function(value) {
      total = total + value;
      if (label) {
        return total;
      }
      return 0;
    };
    return update(step);
  };
}
