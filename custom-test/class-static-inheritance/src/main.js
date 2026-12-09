import { print } from "jayess:console";
import { completion, next } from "jayess:iterator";
import { Base } from "./base.js";
import { Derived, Leaf } from "./derived.js";

function main() {
  const inherited = Leaf.total;
  if (Derived.original !== 17 || Leaf.ready !== 42 || inherited(11) !== 42) { return 1; }
  if (Base.score !== 10 || Derived.score !== 20 || Leaf.score !== 21) { return 2; }
  if (Leaf.measure(11) !== 22 || Base.tracker !== 19) { return 3; }

  const cursor = Leaf.steps();
  if (next(cursor).value !== 19 || next(cursor).value !== 20 || !next(cursor).done) { return 4; }
  if (completion(cursor, 0).value !== 22) { return 5; }
  Leaf.tracker = 23;
  if (Base.tracker !== 23 || Derived.tracker !== 23) { return 6; }
  print(42);
  return 42;
}
