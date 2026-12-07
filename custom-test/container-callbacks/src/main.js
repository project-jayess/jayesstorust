import * as array from "jayess:array";
import * as object from "jayess:object";
import { print } from "jayess:console";

function identity(value) { return value; }

function wrap(record) {
  const read = () => { return record.offset; };
  return (value) => value + read();
}

function initialize() {
  const queue = array.mutable([40]);
  const state = object.mutable({ pending: queue });
  const callback = (offset) => {
    const pending = object.get(state, "pending") ?? queue;
    return (array.pop(pending) ?? 0) + offset;
  };
  return { queue: queue, callback: callback };
}

function snapshotHandler() {
  const build = array.mutable([identity]);
  const snapshot = array.snapshot(build);
  const fixed = { invoke: identity };
  array.pop(build);
  return (value) => {
    for (const callback of snapshot) {
      return fixed.invoke(callback(value));
    }
    return 0;
  };
}

function counter(start) {
  var total = start;
  return (step) => { total = total + step; return total; };
}

function main() {
  const increment = counter(40);
  const tasks = array.mutable([increment]);
  const handlers = object.mutable({ active: increment });
  array.push(tasks, increment);
  object.set(handlers, "second", increment);
  const task = array.pop(tasks);
  const handler = object.get(handlers, "second");
  if (task?.(1) !== 41 || handler?.(1) !== 42) { return 1; }
  object.set(handlers, "named", identity);
  const named = object.get(handlers, "named");
  if (named?.(42) !== 42) { return 2; }
  object.set(handlers, "wrapped", wrap({ offset: 2 }));
  const wrapped = object.get(handlers, "wrapped");
  if (wrapped?.(40) !== 42) { return 3; }
  const pending = initialize();
  array.push(pending.queue, 41);
  array.push(tasks, pending.callback);
  const next = array.pop(tasks);
  if (next?.(1) !== 42 || array.length(pending.queue) !== 1) { return 4; }
  object.set(handlers, "snapshot", snapshotHandler());
  const saved = object.get(handlers, "snapshot");
  if (saved?.(42) !== 42) { return 5; }
  print(42);
  return 42;
}
