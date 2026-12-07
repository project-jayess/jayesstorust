import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function* lookup(first, second) {
  var items = first;
  const replace = () => { items = second; return "index"; };
  const score = items[(yield replace()) ?? 0];
  return (score ?? 0) + items[0];
}

function main() {
  const items = [1];
  const iterator = lookup(items, [19]);
  const first = next(iterator);
  if (first.value !== "index") { return 1; }
  items[0] = 23;
  const end = next(iterator);
  const result = completion(iterator, 0);
  if (!end.done || result.value !== 42) { return 2; }
  print(42);
  return 42;
}
