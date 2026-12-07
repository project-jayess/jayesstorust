import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

for (const [probe, feature] of [
  ["crypto-x509", "metadata and validity checks"],
  ["crypto-x509-chain", "verification metadata and ordered chain summaries"],
]) test(`X.509 ${feature} agree in both compiler modes`, { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL(`../custom-test/${probe}/src/main.js`, import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.match(readFileSync(generated.manifestPath, "utf8"), /jayess_x509.*x509-parser.*0\.18\.1/u);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], {
    cwd: new URL("../", import.meta.url), encoding: "utf8", timeout: 10000,
  });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
