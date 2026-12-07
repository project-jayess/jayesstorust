import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const probe = readFileSync(new URL("../custom-test/toml/src/main.js", import.meta.url), "utf8");

test("TOML formatting alone declares the dependency without invoking Cargo", (t) => {
  const { entry, output } = fixture(t, `
    import { stringify } from "jayess:toml";
    function main() { stringify({ key: "value" }); return 0; }
  `);
  const generated = transpileFile(entry, output);
  assert.match(readFileSync(generated.manifestPath, "utf8"), /jayess_toml.*toml.*1\.2\.3/u);
  assert.equal(existsSync(join(output, "target")), false);
});

test("native TOML parses, formats, and rejects unrepresentable values", { skip: !cargoAvailable }, async (t) => {
  const { entry, output } = fixture(t, probe);
  const generated = transpileFile(entry, join(dirname(output), "source-only"));
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
