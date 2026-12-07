import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const probe = new URL("../custom-test/rust-optional-sequences/", import.meta.url);
const cargoManifest = fileURLToPath(new URL("Cargo.toml", probe));

test("Rust optional sequence elements still require the underlying element type", (t) => {
  const { entry, output } = fixture(t, `
    import { numbers } from "rust:optional-probe";
    function main() { numbers([1, null, "two"]); return 0; }
  `);
  assert.throws(() => transpileFile(entry, output, { cargoManifest }), /require sequence of number or null/u);
});

test("optional elements round-trip across native vectors and slices", { skip: !cargoAvailable }, async (t) => {
  const { entry, output } = fixture(t, readFileSync(new URL("src/main.js", probe), "utf8"));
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
