import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("class methods keep the selected receiver when their cursors or tasks run later", async (t) => {
  const probe = new URL("../custom-test/class-method-suspension/src/", import.meta.url);
  const read = (file) => readFileSync(new URL(file, probe), "utf8");
  const { entry, output, write } = fixture(t, read("main.js"));
  write("score.js", read("score.js"));

  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("the native probe checks yields, cleanup, and deferred awaits", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output);
    const sources = ({ entryPath }) => {
      const src = dirname(entryPath);
      return readdirSync(src).sort().map((file) => [file, readFileSync(join(src, file), "utf8")]);
    };
    assert.deepEqual(sources(built), sources(generated));
    assert.deepEqual(readFileSync(built.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
});

test("class constructors stay synchronous and async generators are diagnosed", () => {
  for (const member of ["async constructor() {}", "*constructor() {}"]) {
    assert.throws(() => transpile(`class Score { ${member} }`), /A class constructor must be synchronous and cannot yield/u);
  }
  assert.throws(() => transpile("class Score { static async * steps() {} }"), /Async generators are unsupported/u);
});
