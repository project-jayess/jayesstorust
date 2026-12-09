import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const sources = new URL("../custom-test/class-super-dispatch/src/", import.meta.url);
const read = (name) => readFileSync(new URL(name, sources), "utf8");

test("computed super calls respect inheritance and preserve the key across suspension", async (t) => {
  const { entry, output, write } = fixture(t, read("main.js"));
  for (const name of readdirSync(sources).filter((name) => name !== "main.js")) write(name, read(name));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const rustFiles = ({ entryPath }) => {
    const directory = dirname(entryPath);
    return readdirSync(directory).sort().map((file) => readFileSync(join(directory, file)));
  };

  await t.test("the executable selects the nearest public method and retains its receiver", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output);
    assert.deepEqual(rustFiles(built), rustFiles(generated));
    const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});

test("computed super calls check keys and candidate argument types", () => {
  const source = (key, argument) => `
    class Base { points(value) { return value + 1; } }
    class Derived extends Base { read(key, value) { return super[key](value); } }
    function main() { const instance = new Derived(); instance.read(${key}, ${argument}); return 42; }
  `;
  assert.throws(() => transpile(source("42", "0")), /Super method keys require string values/u);
  assert.throws(() => transpile(source('"points"', "true")), /[Nn]umber/u);
});
