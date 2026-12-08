import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("instance field initializers reuse ordered values in their declaring module", async (t) => {
  const probe = new URL("../custom-test/class-field-initializers/src/", import.meta.url);
  const read = (file) => readFileSync(new URL(file, probe), "utf8");
  const { entry, output, write } = fixture(t, read("main.js"));
  write("score.js", read("score.js"));

  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("both modes emit the same Rust and the native probe prints 42", { skip: !cargoAvailable }, async () => {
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

test("instance field initializers diagnose unresolved fields and unfinished receiver access", () => {
  for (const [members, diagnostic] of [
    ["start = this.later; later = 42;", /Cannot use instance field 'later' before its initializer/u],
    ["start = this.unknown;", /Unknown instance field 'unknown'/u],
    ["start = this;", /Use 'this\.field' to read an earlier instance field/u],
    ["start = 42; callback = () => this.start;", /A field initializer cannot capture 'this'/u],
  ]) {
    const source = `class Score { ${members} } function main() { new Score(); return 42; }`;
    assert.throws(() => transpile(source), diagnostic, members);
  }
});
