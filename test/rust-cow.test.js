import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("Cow signature discovery accepts text and supported slices", () => {
  assert.deepEqual(Object.keys(rustExports(`
    pub fn text(value: Cow<'_, str>) {}
    pub fn bytes(value: std::borrow::Cow<'static, [u8]>) {}
    pub fn sequence(value: Vec<Option<Cow<'_, str>>>) {}
    pub fn pairs(value: Cow<'_, [(i16, bool)]>) {}
    pub fn array(value: Cow<'_, [u8; 4]>) {}
    pub fn references(value: Cow<'static, [&'static str]>) {}
    pub fn custom(value: Cow<'_, [Custom]>) {}
    pub fn borrowed(value: &Cow<'static, str>) -> Cow<'static, str> {}
    pub fn static_outer_input(value: &'static Cow<'static, str>) {}
    pub fn static_outer_return() -> &'static Cow<'static, str> {}
  `)), ["text", "bytes", "sequence", "pairs", "borrowed", "static_outer_return"]);
});

for (const [source, description] of [
  ["main.js", "Rust Cow values cross the boundary as owned Jayess data"],
  ["sequences.js", "Rust Cow sequences preserve nullable entries and copy byte rows"],
  ["slices.js", "Rust Cow slices preserve checked numbers, tuples, and borrowed results"],
]) test(description, { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/rust-cow/", import.meta.url);
  const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", probe)) };
  const { entry, output } = fixture(t, readFileSync(new URL(`src/${source}`, probe), "utf8"));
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
