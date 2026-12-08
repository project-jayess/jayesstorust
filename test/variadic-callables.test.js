import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("a first-class callable shares one signature across argument counts", async (t) => {
  const source = readFileSync(new URL("../custom-test/variadic-callables/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  const rust = readFileSync(generated.entryPath, "utf8");
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.equal(rust, transpile(source));

  await t.test("native aliases, defaults, spreads, and optional calls", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output);
    assert.equal(readFileSync(compiled.entryPath, "utf8"), rust);
    assert.deepEqual(readFileSync(compiled.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
});

test("variadic calls check their minimum argument count and rest type", () => {
  const source = (args) => `
    function main() {
      const calculate = (...items) => items[1] * 2;
      return calculate(${args});
    }
  `;
  assert.throws(() => transpile(source("1")), /expects at least 2 arguments/u);
  assert.throws(() => transpile(source('1, "2"')), /Function arguments require number values/u);
});

test("runtime spreads need an explicit fixed prefix", () => {
  assert.throws(() => transpile(`
    import { mutable } from "jayess:array";
    function main() {
      const calculate = (base, ...items) => base;
      return calculate(...mutable([42]));
    }
  `), /requires fixed arguments before a runtime spread/u);
});
