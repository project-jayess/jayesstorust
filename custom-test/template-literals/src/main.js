import { print } from "jayess:console";

function next(counter) {
  counter.value = counter.value + 1;
  return counter.value;
}

function extract(input) { return input.value; }

function withDefault(text = `\x41 \ud83d\ude00 ${extract({ value: 42 })}`) { return text; }

function choose(value) {
  if (value === 1) { return "é"; }
  if (value === 2) { return false; }
  if (value === 3) { return 42; }
  return null;
}

function main() {
  const counter = { value: 0 };
  const order = (`order (${extract({ value: next(counter) })}, ${`nested ${next(counter)}`})`);
  if (order !== "order (1, nested 2)" || counter.value !== 2) { return 1; }
  const values = `plain: ${choose(1)}, ${choose(2)}, ${choose(3)}, ${choose(4)}`;
  if (values !== "plain: é, false, 42, null") { return 2; }
  if (withDefault() !== "A 😀 42") { return 4; }
  const escaped = `\`\${literal} \u03bb
42`;
  if (escaped !== "`${literal} λ\n42") { return 3; }
  print(`answer: ${42}`);
  return 42;
}
