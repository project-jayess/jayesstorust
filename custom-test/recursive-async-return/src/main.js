import { waitSync } from "jayess:async";
import { print } from "jayess:console";

async function collect(depth) {
  if (depth === 0) { return null; }
  const prior = await collect(depth - 1);
  return { score: (prior?.score ?? 39) + 1 };
}

async function first(depth) {
  if (depth === 0) { return "ready"; }
  return await second(depth - 1);
}

async function second(depth) {
  return await first(depth);
}

function main() {
  const result = waitSync(collect(3));
  if (result === null || result.score !== 42 || waitSync(first(2)) !== "ready") { return 1; }
  print(result.score);
  return 42;
}
