import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const probe = new URL("../custom-test/rust-const-functions/", import.meta.url);
const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", probe)) };

test("fixed array shapes specialize Rust const parameters and preserve concrete results", async (t) => {
  const source = readFileSync(new URL("src/main.js", probe), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly, options);
  const rust = readFileSync(generated.entryPath, "utf8");
  assert.match(rust, /r#copy_row::<0>/u);
  assert.match(rust, /r#dimensions::<3, 2>/u);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("the native crate sees the same instantiated lengths", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output, options);
    for (const key of ["entryPath", "manifestPath"]) {
      assert.deepEqual(readFileSync(built[key]), readFileSync(generated[key]));
    }
    const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
});

test("Rust const inference reports incompatible lengths or missing shape evidence without Cargo", (t) => {
  const { output, write } = fixture(t, "");
  for (const [call, message] of [
    ["combine([[10], [20, 30]])", /Conflicting fixed array lengths for Rust const parameter 'N'/u],
    ["missing()", /Cannot infer Rust const parameter 'N' from fixed array arguments/u],
    ["copy_row([true])", /Arguments to 'copy_row' require array \[number\] values/u],
    [`copy_row([${Array(33).fill("0").join(", ")}])`, /exceed the supported ABI shape/u],
  ]) {
    const entry = write("case.js", `
      import { combine, copy_row, missing } from "rust:const-functions";
      function main() { ${call}; }
    `);
    assert.throws(() => transpileFile(entry, output, options), message, call);
  }
  assert.equal(existsSync(output), false);
});
