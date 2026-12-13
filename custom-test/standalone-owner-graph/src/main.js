import { length, mutable, pop, push } from "jayess:array";
import { resolved, waitSync } from "jayess:async";
import { print } from "jayess:console";
import { includes } from "jayess:string";

class Carrier {
  #contents = { value: null };
  constructor(value) { this.#contents.value = value; }
  value() { return this.#contents.value; }
  clear() { this.#contents.value = null; }
}

function main() {
  const root = { next: null };
  const kept = mutable([root]);
  var tail = root;
  for (var depth = 0; depth < 6000; depth++) {
    tail = { next: tail };
    push(kept, tail);
  }

  const carrier = new Carrier(tail);
  const task = resolved(carrier.value);
  try {
    root.next = task;
    return 1;
  } catch (reason) {
    if (!includes(reason, "Cyclic container storage") || root.next !== null) { return 2; }
  }

  const retained = waitSync(task);
  if (retained() !== tail) { return 3; }
  carrier.clear();
  tail = root;
  while (length(kept) > 1) { pop(kept); }
  print(42);
  return 42;
}
