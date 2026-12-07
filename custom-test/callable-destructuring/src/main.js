import { print } from "jayess:console";

function points({ position: [x, y] }) {
  return x + y;
}

function counter(start) {
  var count = start;
  return function ({ step }, [scale]) {
    count = count + step * scale;
    return count;
  };
}

function main() {
  const score = points;
  const arrow = ([, { ["amount"]: value }]) => value;
  const add = counter(score({ position: [10, 14] }));
  add({ step: 5 }, [2]);
  const result = add({ step: arrow([0, { amount: 4 }]) }, [2]);
  print(result);
  return result;
}
