import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("walkSync checks its options during transpilation", () => {
  assert.throws(() => transpile(`
    import { walkSync } from "jayess:fs";
    function main() { walkSync("tree", { unknown: true }); return 0; }
  `), /walkSync/u);
});

test("walkSync emits deterministic native traversal and returns sorted records", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/filesystem-walk/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const cwd = dirname(output);
  const sourceOnly = join(cwd, "source-only");
  const generated = transpileFile(entry, sourceOnly);
  const compiled = await compileFile(entry, output);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  assert.equal(existsSync(join(cwd, "tree")), false);
  const run = spawnSync(compiled.executablePath, [], { cwd, encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.deepEqual(run.stdout.trim().split(/\r?\n/u), ["sub", "sub/a.txt", "z.txt"]);
  assert.equal(run.stderr, "");
});
