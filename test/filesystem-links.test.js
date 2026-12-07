import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { prepareLinks } from "../custom-test/filesystem-links/fixture.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

for (const [sourceName, description] of [
  ["main.js", "distinguish live and dangling links from their targets"],
  ["real-path.js", "resolve links to absolute existing paths across task modes"],
]) test(`filesystem link operations ${description}`, { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL(`../custom-test/filesystem-links/src/${sourceName}`, import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const cwd = dirname(output);
  const sourceOnly = join(cwd, "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  prepareLinks(cwd);
  const run = spawnSync(compiled.executablePath, [], { cwd, encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
