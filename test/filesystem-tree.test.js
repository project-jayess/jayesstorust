import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("recursive filesystem options are checked before emission", () => {
  assert.throws(() => transpile(`
    import { removeRecursiveSync } from "jayess:fs";
    function main() { removeRecursiveSync("tree", { force: true }); return 0; }
  `), /Arguments to 'removeRecursiveSync'/u);
});

test("recursive filesystem helpers copy trees and count removed entries", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/filesystem-tree/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const cwd = dirname(output);
  const sourceOnly = join(cwd, "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  assert.equal(existsSync(join(cwd, "source")), false);
  const run = spawnSync(compiled.executablePath, [], { cwd, encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "4");
  assert.equal(existsSync(join(cwd, "copy")), false);
  assert.equal(existsSync(join(cwd, "source", "nested", "empty")), true);
});
