import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("compiles resizable arrays with shared aliasing and snapshot iteration", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/resizable-array/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(compiled.entryPath, "utf8"), transpile(source));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});

test("rejects opaque captures and self-insertion before they can form reference cycles", () => {
  assert.throws(() => transpile(`
    import { mutable } from "jayess:array";
    import { create } from "jayess:events";
    function main() {
      const emitter = create(1);
      mutable([{ nested: () => emitter }]);
      return 0;
    }
  `), /safe for acyclic storage/u);
  assert.throws(() => transpile('import { mutable, push } from "jayess:array"; const a = mutable([1]); push(a, a);'),
    /Resizable array writes require number/u);
  assert.throws(() => transpile('import { mutable, push } from "jayess:array"; const a = mutable([1]); push(a, () => a);'),
    /Resizable array writes require number/u);
});
