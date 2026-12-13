import { completion, next, receive } from "jayess:iterator";
import { print } from "jayess:console";
import { testStructured } from "./structured.js";
import { testClasses } from "./classes.js";
import { testPartial } from "./partial.js";

var calls = 0;

function example(numeric) {
  calls = calls + 1;
  return numeric ? 0 : "";
}

function* read(numeric) {
  return receive(yield 19, example(numeric));
}

function* forward(cursor) {
  return yield* cursor;
}

function main() {
  const cursor = forward(read(true));
  if (next(cursor).value !== 19 || calls !== 0) { return 1; }
  if (!next(cursor, "forty-two").done || calls !== 1) { return 2; }
  const completed = completion(cursor, example(true));
  if (!completed.done || completed.value !== "forty-two" || calls !== 2) { return 3; }

  const wrong = read(false);
  next(wrong);
  next(wrong, true);
  if (completion(wrong, example(false)).value !== null || calls !== 4) { return 4; }
  if (!testStructured()) { return 5; }
  if (!testClasses()) { return 6; }
  if (!testPartial()) { return 7; }
  print(42);
  return 42;
}
