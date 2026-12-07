import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("computed object fields require a statically bounded string key", () => {
  assert.throws(() => transpile("function main() { const item = { [1]: 42 }; return 0; }"),
    /Computed object keys require string/u);
  assert.throws(() => transpile('function main() { const key = "a"; const item = { [key]: 42 }; return 0; }'),
    /require a finite choice/u);
});

test("computed fields preserve key order, sparse slots, and the last write", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/computed-object-keys/src/main.js", import.meta.url), "utf8");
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
