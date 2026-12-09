import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const probe = new URL("../custom-test/scene-text-input/src/", import.meta.url);
const read = (file) => readFileSync(new URL(file, probe), "utf8");

test("edited text shares wrap geometry, selection, and undo across compiler modes", async (t) => {
  const { entry, output, write } = fixture(t, read("main.js"));
  for (const file of ["editing.js", "geometry.js", "input.js"]) write(file, read(file));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.match(readFileSync(generated.manifestPath, "utf8"), /unicode-segmentation/u);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("runs text input and geometry checks through Skia", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output);
    const result = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(result.error);
    assert.equal(result.status, 42, result.stderr || result.stdout);
    assert.equal(result.stdout.trim(), "42");
  });
});
