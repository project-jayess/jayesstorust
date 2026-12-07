import * as queue from "jayess:workqueue";
import { join } from "jayess:thread";
import { print } from "jayess:console";

function double(value) {
  return value * 2;
}

function echo(text) {
  return text;
}

function failWorker(value) {
  if (value === 0) { throw "worker failure"; }
  return value;
}

function main() {
  if (join(queue.run(double, [21])) !== 42) { return 1; }
  const batch = queue.runAll([{ callback: double, args: [21] }, { callback: echo, args: ["native"] }]);
  var count = 0;
  for (const value of queue.joinAll(batch)) {
    if (count === 0 && value !== 42 || count === 1 && value !== "native") { return 2; }
    count = count + 1;
  }
  if (count !== 2) { return 3; }
  for (const value of queue.joinAll(queue.runAll([]))) { return 4; }
  try {
    queue.joinAll(queue.runAll([{ callback: failWorker, args: [0] }, { callback: double, args: [2] }]));
    return 5;
  } catch (message) {
    if (message !== "worker failure") { return 6; }
  }
  print(42);
  return 42;
}
