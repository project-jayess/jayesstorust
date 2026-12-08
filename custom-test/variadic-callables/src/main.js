import * as array from "jayess:array";
import { print } from "jayess:console";

function total(base = 0, ...items) {
  var sum = base;
  for (const item of items) { sum = sum + item; }
  return sum;
}

function apply(callback) {
  return callback() + callback(2, 20, 20);
}

function append(items, value) {
  array.push(items, 100);
  return value;
}

function main() {
  const add = total;
  if (add !== total || add() !== 0 || add(42) !== 42 || apply(add) !== 42) { return 1; }

  const inputs = array.mutable([19]);
  const actions = { add };
  if (actions.add(0, ...inputs, append(inputs, 23)) !== 42) { return 2; }

  const forward = (...items) => add(0, ...items);
  if (forward() !== 0 || forward(...[19, 23]) !== 42) { return 3; }

  const inspect = function (...items) {
    const [head = 10, ...tail] = items;
    return head + array.length(tail);
  };
  const maybe = true ? inspect : null;
  if (maybe?.() !== 10 || maybe?.(40, 99, 99) !== 42) { return 4; }

  const increment = (...items) => {
    items[0] = items[0] + 1;
    return items[0];
  };
  const result = increment(41, 99);
  print(result);
  return result;
}
