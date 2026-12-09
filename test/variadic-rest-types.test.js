import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("rest element types enforce required positions and consistent uses", () => {
  const source = (args) => `
    import { trim } from "jayess:string";
    function main() {
      const choose = (...items) => trim(items[1]);
      choose(${args});
      return 42;
    }
  `;
  assert.throws(() => transpile(source('"one"')), /expects at least 2 arguments/u);
  assert.throws(() => transpile(source('"one", 2')), /Function arguments require string values/u);
  assert.throws(() => transpile(`
    import { trim } from "jayess:string";
    function main() {
      const choose = (...items) => { trim(items[0]); return items[1] * 2; };
      return choose("one", "two");
    }
  `), /rest parameter 'items' has conflicting uses/u);
});

test("callable aliases reuse inferred string and byte rest types across arities", async (t) => {
  const probe = new URL("../custom-test/variadic-rest-types/src/main.js", import.meta.url);
  const source = readFileSync(probe, "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const rust = readFileSync(generated.entryPath, "utf8");
  assert.equal(rust, transpile(source));

  await t.test("the executable handles aliases, optional positions, and sequence spreads", {
    skip: !cargoAvailable,
  }, async () => {
    const compiled = await compileFile(entry, output);
    assert.equal(readFileSync(compiled.entryPath, "utf8"), rust);
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
