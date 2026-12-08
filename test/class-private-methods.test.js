import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("private methods dispatch on same-class instances and retain the selected receiver", async (t) => {
  const probe = new URL("../custom-test/class-private-methods/src/", import.meta.url);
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

test("private method names are lexical and require a direct call", () => {
  for (const [source, diagnostic] of [
    ["function read(record) { return record.#value(); }", /Private member '#value' requires a class scope/u],
    ["class Score { read() { return this.#value(); } }", /Private member '#value' is not declared in this class/u],
    ["class Score { #value() {} #value() {} }", /Duplicate class member '#value'/u],
    ["class Score { #value() {} read() { return this.#value; } }", /Private methods require a direct call/u],
  ]) assert.throws(() => transpile(source), diagnostic);
});

test("a matching private name and source offset in another module do not authorize a call", (t) => {
  const { entry, output, write } = fixture(t, `class Score {
    #value() { return 19; }
    read(other) { return other.#value(); }
  }
  import { Other } from "./other.js";
  function main() {
    const score = new Score();
    const other = new Other();
    return score.read(other);
  }`);
  write("other.js", "class Other { #value() { return 23; } } export { Other };");
  assert.throws(() => transpileFile(entry, output), /Private member '#value' requires an instance of its declaring class/u);
});
