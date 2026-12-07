import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("XML formatting emits standalone Rust without the parser dependency", () => {
  const rust = transpile('import { stringify } from "jayess:xml"; function main() { stringify({ name: "node" }); return 0; }');
  assert.match(rust, /fn valid_name/u);
  assert.doesNotMatch(rust, /roxmltree/u);
});

test("native XML preserves mixed content and diagnoses invalid XML", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/xml/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.match(readFileSync(generated.manifestPath, "utf8"), /roxmltree.*0\.21\.1/u);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
