import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("conflicting parameter requirements are diagnosed during transpilation", () => {
  assert.throws(() => transpile(`
    import { trim } from "jayess:string";
    function main() {
      const incompatible = (input) => { trim(input); return input * 2; };
      return 0;
    }
  `), /Callable parameter 'input' has conflicting uses/u);
});

test("standalone callable parameters infer strings and byte buffers through typed calls", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/callable-parameter-uses/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
