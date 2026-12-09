import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("HTTP dispatch yields during request reads and buffered writes", async (t) => {
  const probe = new URL("../custom-test/http-cooperative-transport/src/", import.meta.url);
  const read = (name) => readFileSync(new URL(name, probe), "utf8");
  const { entry, output, write } = fixture(t, read("main.js"));
  for (const file of readdirSync(probe)) if (file !== "main.js") write(file, read(file));
  const sourceOutput = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOutput);
  assert.equal(existsSync(join(sourceOutput, "target")), false);

  await t.test("sibling tasks release a slow client and cancel an accepted upload", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output);
    const sources = ({ entryPath }) => {
      const directory = dirname(entryPath);
      return readdirSync(directory).sort().map((file) => [file, readFileSync(join(directory, file), "utf8")]);
    };
    assert.deepEqual(sources(built), sources(generated));
    assert.deepEqual(readFileSync(built.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 15000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
