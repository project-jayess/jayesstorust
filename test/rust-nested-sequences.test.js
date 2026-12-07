import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const probe = new URL("../custom-test/rust-nested-sequences/", import.meta.url);
const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", probe)) };

test("nested sequence adapters require compatible leaves before writing Rust", (t) => {
  const { entry, output } = fixture(t, `
    import { adjust } from "rust:nested-probe";
    function main() { adjust([[1], ["invalid"]]); return 0; }
  `);
  assert.throws(() => transpileFile(entry, output, options), /require sequence of sequence of number/);
  assert.equal(existsSync(output), false);
});

test("transpiles and runs nested sequences with ragged and nullable rows", async (t) => {
  const { entry, output } = fixture(t, readFileSync(new URL("src/main.js", probe), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly, options);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("native nested sequence conversions", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output, options);
    assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
});
