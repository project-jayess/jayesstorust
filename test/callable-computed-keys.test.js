import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("inferred callable object shapes require every possible key", () => {
  assert.throws(() => transpile(`
    function main() {
      const read = (flag, { [flag ? "first" : "second"]: value }) => value ?? 0;
      return read(1, { first: 42 });
    }
  `), /Function arguments require object with fields \{first, second\}/u);
});

for (const [probe, description] of [
  ["callable-computed-keys", "select between inferred keys"],
  ["callable-rest-shape", "infer extra fields and positions from rest binding uses"],
  ["callable-rest-arity", "infer a minimum argument count from standalone rest parameter uses"],
]) test(`native callable patterns ${description}`, { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL(`../custom-test/${probe}/src/main.js`, import.meta.url), "utf8");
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
