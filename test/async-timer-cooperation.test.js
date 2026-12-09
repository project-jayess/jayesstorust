import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const sources = new URL("../custom-test/async-timer-cooperation/src/", import.meta.url);
const read = (name) => readFileSync(new URL(name, sources), "utf8");

test("async timer callbacks let local peer tasks run while the callback is suspended", async (t) => {
  const { entry, output, write } = fixture(t, read("main.js"));
  for (const name of readdirSync(sources).filter((name) => name !== "main.js")) write(name, read(name));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const rustFiles = ({ entryPath }) => {
    const directory = dirname(entryPath);
    return readdirSync(directory).sort().map((file) => readFileSync(join(directory, file)));
  };

  await t.test("the executable checks handoff, failure, cancellation, and resumption", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output);
    assert.deepEqual(rustFiles(built), rustFiles(generated));
    assert.deepEqual(readFileSync(built.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
