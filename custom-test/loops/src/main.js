import { print } from "jayess:console";

function main() {
  const result = probe();
  print(result);
  return result;
}

function probe() {
  var count = 0;
  var sum = 0;
  const missing = null;
  const tick = function() {
    count = count + 1;
    return count;
  };
  while (!missing) {
    tick();
    if (count < 7 && count !== 3) {
      sum = sum + 7;
      continue;
    }
    if (count === 3 || tick() >= 8) {
      if (count === 8) {
        break;
      }
    }
  }
  return sum + count - 1;
}
