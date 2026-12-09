import assert from "node:assert/strict";
import { test } from "node:test";
import { transpile } from "jayesstorust";

const program = (body, asynchronous = false) => `
  function* child(value) { yield 19; return value; }
  ${asynchronous ? "async " : ""}function* read(initial, replacement) { ${body} }
  function main() { read(child({ total: 42 }), child(23)); return 0; }
`;

test("a callable writer invalidates completion evidence for a captured binding", () => {
  assert.throws(() => transpile(program(`
    var cursor = initial;
    const replace = () => { cursor = replacement; };
    replace();
    const result = yield* cursor;
    yield result?.total ?? 0;
  `)), /Property access requires an object binding/u);
});

test("unknown calls and suspensions invalidate aliased slot evidence", () => {
  const delegated = "const result = yield* holder.cursor; yield result?.total ?? 0;";
  const holder = "const holder = { cursor: initial };";
  const call = "function replace(holder, cursor) { holder.cursor = cursor; }";
  assert.throws(() => transpile(call + program(`${holder} replace(holder, replacement); ${delegated}`)),
    /Property access requires an object binding/u);
  for (const asynchronous of [false, true]) {
    assert.throws(() => transpile(program(`${holder} yield holder; ${delegated}`, asynchronous)),
      /Property access requires an object binding/u);
  }
});
