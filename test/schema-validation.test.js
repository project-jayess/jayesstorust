import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const source = readFileSync(new URL("../custom-test/schema-validation/src/main.js", import.meta.url), "utf8");

test("schema validation emits the same dependency-free Rust in both compiler modes", async (t) => {
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  const rust = readFileSync(generated.entryPath, "utf8");
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.doesNotMatch(readFileSync(generated.manifestPath, "utf8"), /\[dependencies\]/);
  assert.match(transpile(source), /fn validate_schema/);

  await t.test("native validation reports nested errors in order", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output);
    assert.equal(readFileSync(compiled.entryPath, "utf8"), rust);
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 0, run.stderr);
    assert.deepEqual(run.stdout.trim().split(/\r?\n/), [
      "$.profiles[0].name must be string, got number",
      "$.profiles[0].mode must match one of the allowed values",
      "$.limit is required",
      "$.extra is not allowed",
    ]);
  });
});

test("schema builders reject fields that are not schemas during transpilation", () => {
  assert.throws(() => transpile(`
    import { config } from "jayess:validate";
    function main() { config({ port: 3000 }); return 0; }
  `), /requires an object of validation schemas/);
});
