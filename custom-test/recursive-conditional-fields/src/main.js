import { print } from "jayess:console";

function score(result) {
  return result.score + 1;
}

function read(depth) {
  return { score: depth === 0 ? 39 : score(read(depth - 1)) };
}

function increment(result) {
  return result[0] + 1;
}

function values(depth) {
  return [depth === 0 ? 40 : increment(values(depth - 1))];
}

function main() {
  const result = read(3);
  const array = values(2);
  if (result.score !== 42 || array[0] !== 42) { return 1; }
  print(result.score);
  return 42;
}
