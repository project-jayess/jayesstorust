import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("generator single-statement bodies preserve yield and else ordering", async (t) => {
  const source = readFileSync(new URL("../custom-test/generator-single-statement/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("native generator resumes single statements", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output);
    assert.equal(readFileSync(compiled.entryPath, "utf8"), readFileSync(generated.entryPath, "utf8"));
    const result = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(result.error);
    assert.equal(result.status, 42, result.stderr);
    assert.equal(result.stdout.trim(), "42");
  });
});

test("a generator declaration statement still needs a block", () => {
  assert.throws(() => transpile("function* values() { if (true) const item = 42; yield item; }"),
    /generator declaration in a control body requires braces/);
});
