import { print } from "jayess:console";

function rotate(depth) {
  if (depth === 0) { return null; }
  const prior = rotate(depth - 1);
  return {
    left: prior?.middle ?? 42,
    middle: prior?.right ?? "seed",
    right: prior?.left ?? false
  };
}

function main() {
  const state = rotate(3);
  if (state === null || state.left !== false || state.middle !== 42 || state.right !== "seed") { return 1; }
  print(42);
  return 42;
}
