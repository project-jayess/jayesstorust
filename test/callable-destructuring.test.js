import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("destructures callable inputs through escaped closures, arrows and named values", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/callable-destructuring/src/main.js", import.meta.url);
  const { entry, output } = fixture(t, readFileSync(probe, "utf8"));
  const sourceOnly = transpileFile(entry, join(dirname(output), "source-only"));
  const { executablePath, entryPath } = await compileFile(entry, output);
  assert.equal(readFileSync(entryPath, "utf8"), readFileSync(sourceOnly.entryPath, "utf8"));
  const run = spawnSync(executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.stdout.trim(), "42");
  assert.equal(run.status, 42);
});

test("diagnoses a mismatching fixed shape and dynamically computed pattern keys", () => {
  assert.throws(() => transpile("const read = ({ value }) => value; read({ other: 2 });"),
    /Function arguments.*object/u);
  assert.throws(() => transpile('const key = "value"; const read = ({ [key]: value }) => value;'),
    /Callable destructuring requires a literal object key/u);
});
