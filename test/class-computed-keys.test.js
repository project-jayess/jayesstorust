import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("computed member keys run once in class definition order", async (t) => {
  const probe = new URL("../custom-test/class-computed-keys/src/", import.meta.url);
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

test("computed declarations diagnose non-string keys and duplicate names", () => {
  for (const [source, diagnostic] of [
    ["var key = 7; class Score { [key] = 42; }", /Computed class keys require string values/u],
    ["class Score { [true ? 0 : 'value'] = 42; }", /Computed class keys require string values/u],
    ["class Score { value = 42; ['value']() {} }", /Duplicate class member 'value'/u],
    ["class Score { #value() { return 42; } } function main() { const score = new Score(); return score['#value'](); }",
      /Binding 'score\.#value' is not callable/u],
  ]) assert.throws(() => transpile(source), diagnostic, source);
});
