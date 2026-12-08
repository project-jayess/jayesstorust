import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("class statics initialize in order and share state across modules", async (t) => {
  const probe = new URL("../custom-test/class-statics/src/", import.meta.url);
  const read = (file) => readFileSync(new URL(file, probe), "utf8");
  const { entry, output, write } = fixture(t, read("main.js"));
  write("counter.js", read("counter.js"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("the native build uses the same Rust and the executable prints 42", { skip: !cargoAvailable }, async () => {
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

test("class static diagnostics preserve the field layout and initialization order", () => {
  for (const [source, message] of [
    ["class Score { static first = this.second; static second = 42; }", /before its initializer/u],
    ["class Score { static { Score.second = 1; } static second = 42; }", /before its initializer/u],
    ["class Score { static value = 1; static value() {} }", /Duplicate class member 'value'/u],
    ["class Score { static { return 42; } }", /Cannot return from a module initializer/u],
    ["class Score { static value = 42; } Score.value = 'text';", /static field require number/u],
  ]) assert.throws(() => transpile(source), message, source);
});
