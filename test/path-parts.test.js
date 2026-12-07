import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("checks path part types during transpilation", () => {
  assert.throws(() => transpile(`
    import { format } from "jayess:path";
    function main() { format({ name: 42 }); return 0; }
  `), /requires a string 'name' field/u);
});

test("round-trips native path parts and fills omitted fields", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/path-parts/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(compiled.entryPath, "utf8"), transpile(source));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), process.platform === "win32" ? "C:\\project\\archive.tar.gz" : "/project/archive.tar.gz");
  assert.equal(run.stderr, "");
});
