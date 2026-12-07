import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const probe = new URL("../custom-test/rust-scalar-interop/", import.meta.url);
const cargoManifest = fileURLToPath(new URL("Cargo.toml", probe));

for (const [file, description] of [
  ["main.js", "copies borrowed Rust results before dropping temporary inputs"],
  ["optional.js", "converts nullable Rust scalar arguments and results"],
  ["bytes.js", "copies Rust byte buffers and preserves binary content"],
  ["result.js", "converts Rust Result values and throws string errors"],
  ["tuple.js", "converts nested Rust tuples and borrowed elements into Jayess arrays"],
  ["tuple-arguments.js", "checks and converts fixed arrays to borrowed Rust tuple parameters"],
  ["optional-tuple-arguments.js", "preserves nested optional tuple presence and borrows"],
  ["sequences.js", "bridges Rust scalar vectors and slices as Jayess sequences"],
]) test(description, { skip: !cargoAvailable }, async (t) => {
  const { entry, output } = fixture(t, readFileSync(new URL(`src/${file}`, probe), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly, { cargoManifest });
  const compiled = await compileFile(entry, output, { cargoManifest });
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
  assert.equal(run.stderr, "");
});

test("checks Rust scalar argument types before writing generated files", (t) => {
  const { entry, output } = fixture(t, `
    import { choose } from "rust:scalar-probe";
    function main() { choose(1, "text"); return 0; }
  `);
  assert.throws(() => transpileFile(entry, output, { cargoManifest }), /choose.*boolean/u);
  assert.equal(existsSync(output), false);
});

test("rejects types outside the inner Rust Option signature", (t) => {
  const { entry, output } = fixture(t, `
    import { optional_trim } from "rust:scalar-probe";
    function main() { optional_trim(42); return 0; }
  `);
  assert.throws(() => transpileFile(entry, output, { cargoManifest }), /optional_trim.*string or null/u);
  assert.equal(existsSync(output), false);
});

test("rejects a fixed array that does not match a Rust tuple parameter", (t) => {
  const { entry, output } = fixture(t, `
    import { read_tuple } from "rust:scalar-probe";
    function main() { read_tuple(["label"], 0); return 0; }
  `);
  assert.throws(() => transpileFile(entry, output, { cargoManifest }), /read_tuple.*array/u);
  assert.equal(existsSync(output), false);
});

test("rejects mixed arrays for homogeneous Rust slices", (t) => {
  const { entry, output } = fixture(t, `
    import { tail_samples } from "rust:scalar-probe";
    function main() { tail_samples([0, false]); return 0; }
  `);
  assert.throws(() => transpileFile(entry, output, { cargoManifest }), /tail_samples.*sequence of number/u);
  assert.equal(existsSync(output), false);
});
