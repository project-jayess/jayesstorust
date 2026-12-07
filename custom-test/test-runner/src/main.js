import { assertEqual, assertOk, run, test } from "jayess:test";
import { waitSync } from "jayess:async";
import { print } from "jayess:console";

async function asyncCase() {
  assertEqual(1, 1);
  return "ignored";
}

async function failingCase() {
  assertOk(false, "expected failure");
}

function main() {
  const state = { calls: 0 };
  const direct = test("direct", () => { state.calls = state.calls + 1; });
  const pending = run([direct, test("failed", failingCase), test("async", asyncCase)]);
  if (state.calls !== 0) { return 1; }
  const summary = waitSync(pending);
  if (summary.total !== 3 || summary.passed !== 2 || summary.failed !== 1 || state.calls !== 1) { return 2; }
  var index = 0;
  for (const result of summary.results) {
    if (result.durationMillis !== 0 || result.failed === result.passed) { return 3; }
    if (index === 1 && (result.name !== "failed" || result.error !== "expected failure" || !result.failed)) { return 4; }
    if (index !== 1 && (result.error !== null || !result.passed)) { return 5; }
    index = index + 1;
  }
  const empty = waitSync(run([]));
  if (empty.total !== 0 || index !== 3) { return 6; }
  print(42);
  return 42;
}
