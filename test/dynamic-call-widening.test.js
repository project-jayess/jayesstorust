import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("widens locals from typed dynamic container operations", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/dynamic-call-widening/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(compiled.entryPath, "utf8"), transpile(source));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
  assert.equal(run.stderr, "");
});

test("keeps intrinsic diagnostics in ordinary semantic analysis", () => {
  assert.throws(() => transpile(`
    import * as array from "jayess:array";
    function main() {
      const items = array.mutable(["ready"]);
      var value = 42;
      value = array.get(items, "bad");
      return 0;
    }
  `), /Array indices require number/u);
});
