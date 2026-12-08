import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const probe = new URL("../custom-test/rust-result-rows/", import.meta.url);
const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", probe)) };

test("returning borrowed rows does not allow static input borrows", (t) => {
  const { entry, output } = fixture(t, `
    import { take_rows } from "rust:result-rows";
    function main() { return take_rows([["label", 42]]); }
  `);
  assert.throws(() => transpileFile(entry, output, options), /take_rows/u);
});

test("Rust sequence results copy borrowed row fields and propagate element errors", async (t) => {
  const { entry, output } = fixture(t, readFileSync(new URL("src/main.js", probe), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly, options);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("native rows outlive their Rust borrows", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output, options);
    assert.deepEqual(readFileSync(compiled.entryPath), readFileSync(generated.entryPath));
    assert.deepEqual(readFileSync(compiled.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
