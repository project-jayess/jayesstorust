import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { twoFrameGif } from "../custom-test/animation-fixture.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

for (const [probe, description] of [
  ["collections-animation", "Skia animations retain identity and play after collection lookup"],
  ["collections-scene", "Skia scenes retain identity and render after collection lookup"],
]) test(description, { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL(`../custom-test/${probe}/src/main.js`, import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const cwd = dirname(output);
  const generated = transpileFile(entry, join(cwd, "source-only"));
  assert.equal(existsSync(join(cwd, "source-only", "target")), false);
  if (probe === "collections-animation") writeFileSync(join(cwd, "frames.gif"), twoFrameGif);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { cwd, encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
