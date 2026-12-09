import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("unrestricted class keys preserve typed inherited members and object views", async (t) => {
  const probe = new URL("../custom-test/class-unrestricted-keys/src/", import.meta.url);
  const read = (name) => readFileSync(new URL(name, probe), "utf8");
  const { entry, output, write } = fixture(t, read("main.js"));
  for (const name of readdirSync(probe)) if (name !== "main.js") write(name, read(name));
  const sourceOutput = join(dirname(output), "source-only");
  const sourceOnly = transpileFile(entry, sourceOutput);
  assert.equal(existsSync(join(sourceOutput, "target")), false);

  await t.test("native execution uses the same Rust project and prints 42", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output);
    const sources = ({ entryPath }) => {
      const directory = dirname(entryPath);
      return readdirSync(directory).sort().map((name) => [name, readFileSync(join(directory, name), "utf8")]);
    };
    assert.deepEqual(sources(built), sources(sourceOnly));
    assert.deepEqual(readFileSync(built.manifestPath), readFileSync(sourceOnly.manifestPath));
    for (const args of [[], ["雪 key"]]) {
      const run = spawnSync(built.executablePath, args, { encoding: "utf8", timeout: 10000 });
      assert.ifError(run.error);
      assert.equal(run.status, 42, run.stderr);
      assert.equal(run.stdout.trim(), "42");
    }
  });
});
