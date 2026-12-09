import { print } from "jayess:console";
import { next, completion } from "jayess:iterator";
import { Default, DefaultLeaf, Leaf } from "./derived.js";
import { checksUninitializedRead } from "./initialization.js";

function main() {
  const value = new Leaf(11);
  const { points, extra } = value;
  if (points !== 13 || extra !== 21 || value.score() !== 42) { return 1; }
  const owner = value.parentOwner();
  if (owner() !== value || new Default().points !== 8 || new DefaultLeaf(40).points !== 42) { return 2; }
  const cursor = value.steps();
  if (next(cursor).value !== 42 || !next(cursor).done) { return 3; }
  if (completion(cursor, value).value !== value || !checksUninitializedRead()) { return 4; }
  print(42);
  return 42;
}
