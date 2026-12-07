import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("spread reports operands whose shapes cannot be expanded", () => {
  assert.throws(() => transpile("function main() { const a = { ...[1] }; return 0; }"),
    /Object spread requires a fixed object/u);
  assert.throws(() => transpile("function main() { const a = [...{ value: 1 }]; return 0; }"),
    /Array spread requires a fixed array/u);
});

test("fixed spread copies fields in order and preserves nested identity", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/aggregate-spread/src/main.js", import.meta.url), "utf8");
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
