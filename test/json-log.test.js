import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("JSON serialization diagnoses unsupported nested values", () => {
  assert.throws(() => transpile('import { stringify } from "jayess:json"; function main() { stringify({ fn: () => 1 }); return 0; }'),
    /requires a JSON-compatible value/u);
});

test("native logging uses JSON serialization and routes levels", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/json-log/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  const rust = readFileSync(compiled.entryPath, "utf8");
  assert.equal(readFileSync(generated.entryPath, "utf8"), rust);
  assert.equal(transpile(source), rust);
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.deepEqual(run.stdout.trim().split(/\r?\n/u), ["[debug] starting", "[info] ready", "[custom] done", "42"]);
  assert.deepEqual(run.stderr.trim().split(/\r?\n/u), ["[warn] warning", "[error] failure", "[warn] explicit"]);
});
