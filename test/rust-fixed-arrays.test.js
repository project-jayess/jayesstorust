import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { rustExports } from "../src/modules/rust-signatures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const probe = new URL("../custom-test/rust-fixed-arrays/", import.meta.url);
const cargoManifest = fileURLToPath(new URL("Cargo.toml", probe));

test("Rust fixed-array discovery validates element shapes and limits expanded slots", () => {
  assert.deepEqual(Object.keys(rustExports(`
    pub fn rows(value: [Option<(i16, [u8; 2])>; 2]) {}
    pub fn wrapped(value: [Arc<Box<[i16; 2]>>; 2]) -> [Cow<'static, str>; 2] {}
    pub fn variants(value: [std::task::Poll<i16>; 2]) -> [std::io::Result<i16>; 2] {}
    pub fn too_wide(value: [[Option<(i16, i16)>; 16]; 16]) {}
    pub fn wrapped_too_wide(value: [Rc<[[i16; 32]; 32]>; 2]) {}
    pub fn fallible_too_wide() -> [Result<[[i16; 32]; 32], String>; 1] {}
    pub fn unknown_wrapper(value: [Rc<Custom>; 0]) {}
    pub fn unknown(value: [Custom; 0]) {}
    pub fn unsupported_error_input(value: [std::io::Result<i16>; 0]) {}
    pub fn unsupported_error_result() -> [Result<i16, bool>; 0] {}
  `)), ["rows", "wrapped", "variants"]);
});

test("Rust fixed-array lengths normalize integer bases, separators, and usize suffixes", () => {
  assert.deepEqual(rustExports(`
    pub fn relay(input: &[[u8; 0xA]; 0b1_0]) -> [[u8; 0o12]; 2_usize] {}
    pub fn wrong_suffix(input: [u8; 2_u16]) {}
  `), {
    relay: { parameters: ["&[[u8; 10]; 2]"], result: "[[u8; 10]; 2]" },
  });
});

test("Rust fixed arrays accept bounded arithmetic expressions without evaluating Rust code", () => {
  assert.deepEqual(rustExports(`
    pub fn nested(input: &[[u8; (1 + 2) * 3]; 1 + 2 * 3]) -> [i16; 9 / 2 + 8 % 3] {}
    pub fn negative(input: [u8; 1 - 2 + 3]) {}
    pub fn division(input: [u8; 2 / 0]) {}
    pub fn overflow(input: [u8; (0xffff_ffff + 1) / 0xffff_ffff]) {}
    pub fn computed(input: [u8; length()]) {}
  `), {
    nested: { parameters: ["&[[u8; 9]; 7]"], result: "[i16; 6]" },
  });
});

test("Rust fixed arrays require the declared length and element types", (t) => {
  for (const argument of ['["one"]', '["one", 2]']) {
    const { entry, output } = fixture(t, `
      import { reverse } from "rust:fixed-probe";
      function main() { reverse(${argument}); return 0; }
    `);
    assert.throws(() => transpileFile(entry, output, { cargoManifest }),
      /Arguments to 'reverse' require array \[string, string\]/u);
  }
});

for (const [name, description] of [
  ["main.js", "round-trip through native calls"],
  ["wrappers.js", "preserve boxed, copy-on-write, and shared elements"],
]) test(`Rust fixed arrays ${description}`, { skip: !cargoAvailable }, async (t) => {
  const { entry, output } = fixture(t, readFileSync(new URL(`src/${name}`, probe), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly, { cargoManifest });
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output, { cargoManifest });
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
