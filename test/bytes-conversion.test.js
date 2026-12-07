import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("rejects nonnumeric inputs to bytes.fromArray", () => {
  assert.throws(() => transpile(`
    import { fromArray } from "jayess:bytes";
    function main() { fromArray([0, "42"]); return 0; }
  `), /requires an array of numbers/u);
});

test("converts numeric arrays by copy and checks mixed byte values", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/bytes-conversion/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(compiled.entryPath, "utf8"), transpile(source));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
  assert.equal(run.stderr, "");
});
