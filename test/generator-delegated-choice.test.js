import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("delegated choices cannot be used as ordinary operands", () => {
  for (const value of ["(true ? yield* [] : 1) + 1", "(true ? yield* [] : 1) ? 2 : 3", "yield* (true ? yield* [] : [])"]) {
    assert.throws(() => transpile(`function* items() { return ${value}; } function main() { return 0; }`),
      /A delegated yield must be the entire return value or a conditional return arm/u);
  }
});

test("generator return arms delegate lazily and preserve completion through cleanup", async (t) => {
  const source = readFileSync(new URL("../custom-test/generator-delegated-choice/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  const rust = readFileSync(generated.entryPath, "utf8");
  assert.equal(rust, transpile(source));
  assert.doesNotMatch(rust, /"unreachable"/u);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("native returns preserve the chosen completion", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output);
    assert.equal(readFileSync(built.entryPath, "utf8"), rust);
    const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
