import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("optional property reads check every present receiver alternative", () => {
  assert.throws(() => transpile(`
    function choose(flag) { return flag ? { label: "ready" } : 0; }
    function main() {
      const result = choose(true);
      return result?.label === "ready" ? 42 : 0;
    }
  `), /Property access requires an object binding/u);
});

test("required fields must exist in every layout and writes require one layout", () => {
  const program = (statement) => `
    function choose(flag) { return flag ? { label: "ready", score: 42 } : { score: 0 }; }
    function main() { const result = choose(true); ${statement}; return 0; }
  `;
  assert.throws(() => transpile(program("const label = result.label")), /Unknown object field 'label'/u);
  assert.throws(() => transpile(program("result.score = 42")), /Assigning a field requires a single fixed aggregate layout/u);
});

test("nullable recursive returns retain complementary evidence by record layout", async (t) => {
  const source = readFileSync(new URL("../custom-test/recursive-nullable-evidence/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  const rust = readFileSync(generated.entryPath, "utf8");
  assert.equal(rust, transpile(source));
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("native optional projections read the selected record and evaluate each key once", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output);
    assert.equal(readFileSync(built.entryPath, "utf8"), rust);
    const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
