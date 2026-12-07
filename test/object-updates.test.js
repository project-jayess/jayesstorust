import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("object updates reject invalid keys, incompatible values, and closure writes", () => {
  const source = (body) => `
    import { assign, fromEntries } from "jayess:object";
    function main() { ${body} return 0; }
  `;
  assert.throws(() => transpile(source("fromEntries([[1, 42]]);")),
    /object\.fromEntries requires two-item pairs with string keys/u);
  assert.throws(() => transpile(source('assign({ score: 0 }, { score: "42" });')),
    /Writes to field 'score' in object\.assign require number/u);
  assert.throws(() => transpile(source("assign({ score: 0 }, { extra: 1 });")),
    /object\.assign cannot add field 'extra'/u);
  assert.throws(() => transpile(source("const callback = () => 42; assign({ callback }, { callback });")),
    /object\.assign cannot write a fixed field that can hold a closure/u);
});

test("object updates preserve aliases and catch writes to absent fixed fields", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/object-updates/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.equal(readFileSync(generated.entryPath, "utf8"), transpile(source));
  const compiled = await compileFile(entry, output);
  assert.deepEqual(readFileSync(generated.entryPath), readFileSync(compiled.entryPath));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr || run.stdout);
  assert.equal(run.stdout.trim(), "42");
});
