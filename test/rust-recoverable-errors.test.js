import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("Rust error discovery recognizes standard display errors and rejects unknown error types", () => {
  const signatures = rustExports(`
    pub fn parse() -> Result<i16, core::num::ParseIntError> {}
    pub fn formatting() -> std::fmt::Result {}
    pub fn message() -> Result<i16, std::borrow::Cow<'static, str>> {}
    pub fn shared() -> Result<i16, std::sync::Arc<dyn std::error::Error + Send + Sync>> {}
    pub fn nested() -> Result<i16, std::rc::Rc<Box<std::ffi::NulError>>> {}
    pub fn borrowed() -> Result<i16, &'static (dyn core::error::Error + Sync)> {}
    pub fn unknown() -> Result<i16, CustomError> {}
    pub fn unknown_shared() -> Result<i16, std::rc::Rc<CustomError>> {}
    pub fn unsupported_bound() -> Result<i16, Box<dyn std::error::Error + Unpin>> {}
  `);
  assert.deepEqual(Object.keys(signatures), ["parse", "formatting", "message", "shared", "nested", "borrowed"]);
});

for (const [source, description] of [
  ["main.js", "nested and borrowed results"],
  ["shared.js", "shared and borrowed errors"],
]) {
  test(`Rust errors remain catchable with ${description}`, { skip: !cargoAvailable }, async (t) => {
    const probe = new URL("../custom-test/rust-recoverable-errors/", import.meta.url);
    const cargoManifest = fileURLToPath(new URL("Cargo.toml", probe));
    const { entry, output } = fixture(t, readFileSync(new URL(`src/${source}`, probe), "utf8"));
    const sourceOnly = join(dirname(output), "source-only");
    const generated = transpileFile(entry, sourceOnly, { cargoManifest });
    assert.equal(existsSync(join(sourceOnly, "target")), false);
    const compiled = await compileFile(entry, output, { cargoManifest });
    assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
}
