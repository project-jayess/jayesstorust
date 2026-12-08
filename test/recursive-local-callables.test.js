import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { canSeedCallableResult } from "../src/semantic/callable-argument.js";
import { inferAggregateShape } from "../src/semantic/infer-aggregate-shape.js";
import { arrayType, nullable, recordType } from "../src/semantic/value-types.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const source = readFileSync(new URL("../custom-test/recursive-local-callables/src/main.js", import.meta.url), "utf8");

test("partial callable evidence retains known slot types and order", () => {
  const row = inferAggregateShape({ kind: "array", elements: [undefined, "number"] }, (type) => type, true);
  const actual = recordType([["row", row], ["label", "string"]]);
  const expected = recordType([["row", arrayType(["number", "number"])], ["label", "string"]]);
  assert.equal(canSeedCallableResult(actual, expected), true);
  assert.equal(canSeedCallableResult(actual, nullable(expected)), true);
  assert.equal(canSeedCallableResult(actual, recordType([...expected.fields].reverse())), false);
  assert.equal(canSeedCallableResult(actual, recordType([["row", arrayType(["number", "string"])], ["label", "string"]])), false);
});

test("provisional callable evidence cannot validate a mismatching resolved argument", () => {
  assert.throws(() => transpile(`
    function read(record) { return record?.label ?? "fallback"; }
    function add(row = [0, 0]) { return row[0] + row[1]; }
    function build(depth) {
      const step = depth > 0 ? add : null;
      return { score: step?.([read(build(depth - 1)), 1]), label: "ready" };
    }
    function main() { build(2); return 0; }
  `), /Optional call arguments require array \[number, number\]/u);
});

test("recursive inference uses local aggregate returns and partially known callable arguments", { skip: !cargoAvailable }, async (t) => {
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.equal(readFileSync(generated.entryPath, "utf8"), transpile(source));
  const compiled = await compileFile(entry, output);
  assert.deepEqual(readFileSync(compiled.entryPath), readFileSync(generated.entryPath));
  const run = spawnSync(compiled.executablePath, [], { cwd: dirname(output), encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
