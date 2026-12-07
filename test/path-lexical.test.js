import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("checks each variadic path argument", () => {
  assert.throws(() => transpile(`
    import { join } from "jayess:path";
    function main() { join("src", 42); return 0; }
  `), /join.*string/u);
});

test("lowers lexical operations using the native platform's path rules", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/path-lexical/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(compiled.entryPath, "utf8"), transpile(source));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), process.platform === "win32" ? "C:\\project\\main.js" : "/project/main.js");
  assert.equal(run.stderr, "");
});
