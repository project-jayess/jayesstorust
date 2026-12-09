import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const probe = new URL("../custom-test/generator-cursor-parameters/src/", import.meta.url);
const read = (name) => readFileSync(new URL(name, probe), "utf8");

test("direct calls specialize on cursor completion evidence", async (t) => {
  const { entry, output, write } = fixture(t, read("main.js"));
  write("cursors.js", read("cursors.js"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const sources = ({ entryPath }) => {
    const directory = dirname(entryPath);
    return readdirSync(directory).sort().map((name) => readFileSync(join(directory, name)));
  };

  await t.test("the executable distinguishes shapes and handles changing recursive inputs", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output);
    assert.deepEqual(sources(compiled), sources(generated));
    assert.deepEqual(readFileSync(compiled.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
