import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("private class statics run in order and share their state across instances", async (t) => {
  const probe = new URL("../custom-test/class-private-statics/src/", import.meta.url);
  const read = (file) => readFileSync(new URL(file, probe), "utf8");
  const { entry, output, write } = fixture(t, read("main.js"));
  write("counter.js", read("counter.js"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("the native build uses the same Rust and the executable prints 42", { skip: !cargoAvailable }, async () => {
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

test("private static access checks its lexical scope, receiver, and initialization", () => {
  for (const [source, diagnostic] of [
    ["class Score { static #value = 1; } function main() { return Score.#value; }",
      /Private member '#value' requires a class scope/u],
    ["class Score { static #value = this.#later; static #later = 42; }",
      /Cannot use static field '#later' before its initializer/u],
    ["class Score { static #value = 1; #value() {} }", /Duplicate class member '#value'/u],
    ["class Score { static #value = 42; read() { return this.#value; } } function main() { const score = new Score(); return score.read(); }",
      /Private static member '#value' requires its declaring class/u],
  ]) assert.throws(() => transpile(source), diagnostic);
});

test("a class in another module cannot access a private static with the same spelling", (t) => {
  const { entry, output, write } = fixture(t, `class Score {
    static #value() { return 19; }
    static read() { return Other.#value(); }
  }
  import { Other } from "./other.js";
  function main() { return Score.read(); }`);
  write("other.js", "class Other { static #value() { return 23; } } export { Other };");
  assert.throws(() => transpileFile(entry, output), /Private static member '#value' requires its declaring class/u);
});
