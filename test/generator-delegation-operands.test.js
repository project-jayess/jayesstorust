import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("a delegated completion cannot be coalesced or delegated again", () => {
  for (const value of ["(yield* []) ?? 0", "yield* (yield* [])"]) {
    assert.throws(() => transpile(`function* items() { return ${value}; } function main() { return 0; }`),
      /A delegated yield must be the entire return value/u);
  }
  assert.throws(() => transpile("function* items() { return yield* ((yield 1) ?? 42); } function main() { items(); return 0; }"),
    /Yield delegation requires an array, string, sequence, or iterator/u);
});

test("delegated returns resume their source expression before forwarding the completion", async (t) => {
  const source = readFileSync(new URL("../custom-test/generator-delegation-operands/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  const rust = readFileSync(generated.entryPath, "utf8");
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.equal(rust, transpile(source));

  await t.test("native suspension preserves operands and completion identity", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output);
    assert.equal(readFileSync(compiled.entryPath, "utf8"), rust);
    assert.deepEqual(readFileSync(compiled.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
