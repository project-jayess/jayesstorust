import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const source = readFileSync(new URL("../custom-test/clipboard/src/main.js", import.meta.url), "utf8");

test("clipboard transpile-only mode writes the adapter and Cargo dependency", (t) => {
  const { entry, output } = fixture(t, source);
  const result = transpileFile(entry, output);
  assert.match(readFileSync(result.manifestPath, "utf8"), /jayess_arboard.*arboard.*3.7.0/u);
  assert.equal(existsSync(join(output, "target")), false);
  assert.match(readFileSync(join(dirname(result.entryPath), "jayess_clipboard.rs"), "utf8"), /fn read_text/u);
});

test("native clipboard probe exercises read without changing clipboard contents", { skip: !cargoAvailable }, async (t) => {
  const { entry, output } = fixture(t, source);
  const generated = transpileFile(entry, join(dirname(output), "source-only"));
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
