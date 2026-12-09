import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const sources = new URL("../custom-test/async-local-selection/src/", import.meta.url);
const read = (name) => readFileSync(new URL(name, sources), "utf8");

test("race and any select local tasks through the shared scheduler", async (t) => {
  const { entry, output, write } = fixture(t, read("main.js"));
  for (const name of ["any.js", "race.js"]) write(name, read(name));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const rust = ({ entryPath }) => {
    const directory = dirname(entryPath);
    return readdirSync(directory).sort().map((name) => readFileSync(join(directory, name), "utf8"));
  };

  await t.test("pending bodies yield to peer tasks and rejected reasons keep input order", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output);
    assert.deepEqual(rust(compiled), rust(generated));
    assert.deepEqual(readFileSync(compiled.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
