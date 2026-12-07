import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("Rust map values allow direct text borrows and a single nullable layer", () => {
  assert.deepEqual(Object.keys(rustExports(`
    use std::path::Path;
    pub fn values<'a>(input: HashMap<String, Option<&'a Path>>) -> Vec<HashMap<&'a str, &'a Path>> {}
    pub fn labels() -> &'static BTreeMap<String, &'static str> {}
    pub fn static_input(input: HashMap<String, &'static str>) {}
    pub fn mutable(input: HashMap<String, &mut str>) {}
    pub fn nested(input: HashMap<String, Vec<&Path>>) {}
    pub fn double_option(input: HashMap<String, Option<Option<&str>>>) {}
  `)), ["values", "labels"]);
});

test("Rust maps copy borrowed text values after the native call", { skip: !cargoAvailable }, async (t) => {
  const project = new URL("../custom-test/rust-path-interop/", import.meta.url);
  const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", project)) };
  const { entry, output } = fixture(t, readFileSync(new URL("src/map-values.js", project), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly, options);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output, options);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
