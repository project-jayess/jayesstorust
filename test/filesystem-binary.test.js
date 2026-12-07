import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("requires a bytes value for binary writes", () => {
  assert.throws(() => transpile(`
    import { writeBytesSync } from "jayess:fs";
    function main() { writeBytesSync("file.bin", "text"); return 0; }
  `), /bytes/u);
});

test("round-trips invalid UTF-8 bytes through generated Rust", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/filesystem-binary/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const cwd = dirname(output);
  const binary = join(cwd, "jayess-binary-probe.bin");
  const sourceOnly = join(cwd, "source-only");
  const generated = transpileFile(entry, sourceOnly);
  const compiled = await compileFile(entry, output);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  assert.equal(existsSync(binary), false);
  const run = spawnSync(compiled.executablePath, [], { cwd, encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "255");
  assert.equal(run.stderr, "");
  assert.deepEqual(readFileSync(binary), Buffer.from([255, 0]));
});
