import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { findVectorFont } from "../custom-test/vector-font/fixture.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("Skia loads, measures, and draws a vector font at runtime", async (t) => {
  const source = readFileSync(new URL("../custom-test/vector-font/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const generated = transpileFile(entry, join(dirname(output), "source-only"));
  assert.equal(existsSync(join(dirname(generated.entryPath), "..", "target")), false);
  const font = findVectorFont();
  if (!cargoAvailable || !font) {
    t.diagnostic("Native verification requires Cargo and a TTF or OTF font.");
    return;
  }
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [font], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
