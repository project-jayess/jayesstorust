import assert from "node:assert/strict";
import { test } from "node:test";
import { transpile } from "jayesstorust";

test("recognizes quoted keys and diagnoses duplicates after decoding", () => {
  const rust = transpile('function main() { const data = { "x-y": 42 }; return data["x-y"]; }');
  assert.match(rust, /borrow\(\)\.0/u);
  assert.throws(() => transpile('const data = { key: 1, "\\x6bey": 2 };'), /Duplicate object field 'key'/u);
});
