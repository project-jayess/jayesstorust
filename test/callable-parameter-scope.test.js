import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("callable default inference uses only earlier parameter bindings", () => {
  assert.throws(() => transpile(`
    function main() {
      const callback = (first = second, second = "late") => first;
      callback(null, null);
      return 0;
    }
  `), /Cannot infer callable parameter default without an expected signature/u);
});

test("first-class defaults reuse prior parameters in native code", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/callable-parameter-scope/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
