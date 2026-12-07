import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("format-specific JSON loading can emit standalone Rust", () => {
  const rust = transpile(`
    import { loadJsonSync } from "jayess:config";
    function main() { loadJsonSync("base.json"); return 0; }
  `);
  assert.match(rust, /fn _jayess_read_json/u);
  assert.doesNotMatch(rust, /jayess_toml/u);
});

test("native configuration loads four formats and applies shallow overlays", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/config/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.match(readFileSync(generated.manifestPath, "utf8"), /jayess_toml/u);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], {
    cwd: new URL("../", import.meta.url), encoding: "utf8", timeout: 10000,
  });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
