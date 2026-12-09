import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("method reads retain the selected instance and adapt to a callback signature", async (t) => {
  const probe = new URL("../custom-test/class-method-values/src/", import.meta.url);
  const read = (file) => readFileSync(new URL(file, probe), "utf8");
  const { entry, output, write } = fixture(t, read("main.js"));
  write("score.js", read("score.js"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("the same Rust builds and the executable prints 42", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output);
    function sources({ entryPath }) {
      const src = dirname(entryPath);
      return readdirSync(src).sort().map((file) => [file, readFileSync(join(src, file), "utf8")]);
    }
    assert.deepEqual(sources(built), sources(generated));
    assert.deepEqual(readFileSync(built.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
});

test("method values keep declared methods and assignment diagnostics distinct", () => {
  assert.throws(() => transpile("class Score { score() { return 42; } } function main() { const score = new Score(); score.score = () => 41; return 42; }"),
    /Cannot assign to method 'score'/u);
  assert.throws(() => transpile("class Score { static score() { return 42; } } Score.score = () => 41;"),
    /Cannot assign to method 'score'/u);
});
