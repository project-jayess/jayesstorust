import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("failed numeric guards retain numbers as possible values", () => {
  for (const guard of ["isInteger", "isFinite"]) {
    assert.throws(() => transpile(`
      import { ${guard} as check } from "jayess:number";
      import { fromUtf8 } from "jayess:bytes";
      function main() {
        const value = false ? "text" : 1.5;
        if (!check(value)) { fromUtf8(value); }
        return 0;
      }
    `), /require string values, got number or string/u);
  }
});

test("native numeric guards narrow mixed local values", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/numeric-type-guards/src/main.js", import.meta.url), "utf8");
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
