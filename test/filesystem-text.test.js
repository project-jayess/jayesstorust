import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("checks filesystem paths and content before Rust emission", () => {
  assert.throws(() => transpile(`
    import { writeTextSync } from "jayess:fs";
    function main() { writeTextSync("draft.txt", 42); return 0; }
  `), /string/u);
});

test("transpiles text file operations and runs them only in the native program", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/filesystem-text/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const cwd = dirname(output);
  const data = join(cwd, "jayess-text-probe.txt");
  const generated = transpileFile(entry, join(cwd, "source-only"));
  assert.equal(existsSync(join(cwd, "source-only", "target")), false);
  assert.equal(readFileSync(generated.entryPath, "utf8"), transpile(source));
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(compiled.entryPath, "utf8"), readFileSync(generated.entryPath, "utf8"));
  assert.equal(existsSync(data), false);
  const run = spawnSync(compiled.executablePath, [], { cwd, encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stderr, "");
  assert.equal(run.stdout.trim(), "Jayess → Rust");
  assert.equal(readFileSync(data, "utf8"), "Jayess → Rust");
});

test("exclusive text writes preserve an existing file", { skip: !cargoAvailable }, async (t) => {
  const { entry, output } = fixture(t, `
    import { writeNewTextSync } from "jayess:fs";
    function main() {
      writeNewTextSync("result.txt", "original");
      try { writeNewTextSync("result.txt", "replacement"); }
      catch (error) { return 0; }
      return 1;
    }
  `);
  const built = await compileFile(entry, output);
  const run = spawnSync(built.executablePath, [], { cwd: dirname(output), encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 0, run.stderr);
  assert.equal(readFileSync(join(dirname(output), "result.txt"), "utf8"), "original");
});
