import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("private fields retain identity while public projections omit their slots", async (t) => {
  const probe = new URL("../custom-test/class-private-fields/src/", import.meta.url);
  const read = (file) => readFileSync(new URL(file, probe), "utf8");
  const { entry, output, write } = fixture(t, read("main.js"));
  write("score.js", read("score.js"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("both modes emit the same Rust and the executable prints 42", { skip: !cargoAvailable }, async () => {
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

test("private reads enforce lexical ownership, initialization order, and storage rules", () => {
  const construct = "function main() { new Score(); return 42; }";
  const call = "function main() { const score = new Score(); return score.read({ '#value': 42 }); }";
  for (const [source, diagnostic] of [
    ["function read(score) { return score.#value; }", /Private member '#value' requires a class scope/u],
    ["class Score { #value = 42; #value() {} }", /Duplicate class member '#value'/u],
    [`class Score { #value = this.#later; #later = 42; } ${construct}`, /'#later' before its initializer/u],
    [`class Score { #value = 0; read(score) { return score.#value; } } ${call}`,
      /Private member '#value' requires an instance of its declaring class/u],
    ["class Score { #callback = () => 42; } function main() { const holder = { score: new Score() }; holder.score = new Score(); return 42; }",
      /Assigning a field that can hold a closure/u],
  ]) assert.throws(() => transpile(source), diagnostic);
});
