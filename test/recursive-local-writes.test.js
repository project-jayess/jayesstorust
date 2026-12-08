import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const source = readFileSync(new URL("../custom-test/recursive-local-writes/src/main.js", import.meta.url), "utf8");
const assignment = "({ score: status, status: detail } = previousTally(depth));";

test("recursive writes can also read fields bound by an earlier pattern", () => {
  const separate = source.replace(assignment, `
    const { score, status: previousStatus } = previousTally(depth);
    status = score;
    detail = previousStatus;
  `);
  assert.doesNotThrow(() => transpile(separate));
});

test("recursive write inference rechecks projected values", () => {
  assert.throws(() => transpile(source.replace(assignment, "const previous = previousTally(depth); status = previous.missing;")),
    /Unknown object field 'missing'/u);
  assert.throws(() => transpile(source.replace(assignment, "({ score: status } = { score: { value: 42 } });")),
    /Assignments to this binding require/u);
});

test("recursive result fields widen mutable scalar bindings across replays", async (t) => {
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  const rust = readFileSync(generated.entryPath, "utf8");
  assert.equal(rust, transpile(source));
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("native returns retain the scalar values from each depth", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output);
    assert.equal(readFileSync(built.entryPath, "utf8"), rust);
    const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
