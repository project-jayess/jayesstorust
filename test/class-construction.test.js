import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("class instances and receiver calls work across the module graph", async (t) => {
  const probe = new URL("../custom-test/classes/src/", import.meta.url);
  const read = (file) => readFileSync(new URL(file, probe), "utf8");
  const { entry, output, write } = fixture(t, read("main.js"));
  for (const file of ["apply.js", "score.js"]) write(file, read(file));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("each instance retains its fields and a suspended call retains its receiver", { skip: !cargoAvailable }, async () => {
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

test("class construction is distinct from a function call and uses a fixed field layout", () => {
  for (const [source, message] of [
    ["class Score {} function main() { Score(); return 42; }", /Use 'new' to construct class 'Score'/u],
    ["function factory() {} function main() { new factory(); return 42; }", /must name a class declaration/u],
    ["class Score { value = 1; value() {} }", /Duplicate class member 'value'/u],
    ["class Score { constructor() { return 0; } }", /constructor cannot return a value/u],
    ["class Score extends Base {}", /A base class must name a Jayess class/u],
    ["class Base { constructor(points) {} } class Score extends Base {} function main() { new Score(); return 42; }",
      /The base constructor requires additional arguments/u],
    ["class Score { value = 1; } function main() { const score = new Score(); score.extra = 9; return 42; }",
      /Unknown object field 'extra'/u],
  ]) assert.throws(() => transpile(source), message, source);
});
