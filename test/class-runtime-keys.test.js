import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("runtime class keys select a single typed field or callable", async (t) => {
  const probe = new URL("../custom-test/class-runtime-keys/src/", import.meta.url);
  const read = (name) => readFileSync(new URL(name, probe), "utf8");
  const { entry, output, write } = fixture(t, read("main.js"));
  for (const name of readdirSync(probe)) if (name !== "main.js") write(name, read(name));
  const sourceOutput = join(dirname(output), "source-only");
  const sourceOnly = transpileFile(entry, sourceOutput);
  assert.equal(existsSync(join(sourceOutput, "target")), false);
  const sources = ({ entryPath }) => {
    const directory = dirname(entryPath);
    return readdirSync(directory).sort().map((name) => [name, readFileSync(join(directory, name), "utf8")]);
  };

  await t.test("both modes generate the same project and the executable returns 42", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output);
    assert.deepEqual(sources(built), sources(sourceOnly));
    assert.deepEqual(readFileSync(built.manifestPath), readFileSync(sourceOnly.manifestPath));
    const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
});

test("computed member names reserve their possible slots", () => {
  for (const [source, diagnostic] of [
    ["class Score { [true ? 'left' : 'right'] = 1; right = 2; }", /Duplicate class member 'right'/u],
    ["class A { left() {} } class B extends A { [true ? 'left' : 'right'] = 1; }", /'left' overlaps an inherited member/u],
    ["class A { [true ? 'left' : 'right'] = 1; } class B extends A { right = 2; }", /'right' overlaps an inherited member/u],
    ["class A { static [true ? 'left' : 'right']() {} } class B extends A { static right = 2; }",
      /'right' overlaps an inherited static member/u],
    ["class Score { copy = this.right; [true ? 'left' : 'right'] = 42; } function main() { const s = new Score(); return 0; }",
      /Cannot use instance field 'right' before its initializer/u],
  ]) assert.throws(() => transpile(source), diagnostic, source);
});
