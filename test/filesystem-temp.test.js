import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("temporary filesystem helpers create entries in the host temp directory", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/filesystem-temp/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));

  const scratch = join(dirname(output), "native-temp");
  mkdirSync(scratch);
  const env = { ...process.env, TMP: scratch, TEMP: scratch, TMPDIR: scratch };
  const run = spawnSync(compiled.executablePath, [], { env, encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
  const entries = readdirSync(scratch, { withFileTypes: true });
  assert.equal(entries.length, 4);
  assert.equal(entries.filter((entry) => entry.isDirectory()).length, 1);
  for (const entry of entries) {
    assert.match(entry.name, /^jayess-[a-f0-9-]{36}(?:\.txt)?$/u);
    assert.equal(entry.name.endsWith(".txt"), entry.isFile());
  }
});
