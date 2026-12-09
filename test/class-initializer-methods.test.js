import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const probe = new URL("../custom-test/class-initializer-methods/src/", import.meta.url);
const read = (name) => readFileSync(new URL(name, probe), "utf8");

test("initializer calls dispatch on the final instance in declaration order", async (t) => {
  const { entry, output, write } = fixture(t, read("main.js"));
  for (const name of ["base.js", "standalone.js"]) write(name, read(name));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const sources = ({ entryPath }) => {
    const directory = dirname(entryPath);
    return readdirSync(directory).sort().map((name) => [name, readFileSync(join(directory, name))]);
  };

  await t.test("native methods preserve receiver identity and run once", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output);
    assert.deepEqual(sources(built), sources(generated));
    assert.deepEqual(readFileSync(built.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});

test("initializer methods diagnose pending fields, recursive layouts, and retained receivers", () => {
  const instantiate = "function main() { new Score(); return 0; }";
  for (const [members, diagnostic] of [
    ["start = this.read(); #later = 42; read() { return this.#later; }", /'#later' before its initializer/u],
    ["start = this.make(); make() { return new Score(); }", /Class field layout depends recursively/u],
    ["start = this.read(); read() { return this; }", /cannot retain the unfinished instance/u],
    ["start = 42; readLater = this.get(); get() { return () => this.start; }", /cannot retain the unfinished instance/u],
  ]) {
    assert.throws(() => transpile(`class Score { ${members} } ${instantiate}`), diagnostic);
  }
});
