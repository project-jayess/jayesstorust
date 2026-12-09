import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const probe = new URL("../custom-test/scene-scroll/src/", import.meta.url);
const read = (file) => readFileSync(new URL(file, probe), "utf8");

test("scroll panes share clipping and offsets across input and paint", async (t) => {
  const { entry, output, write } = fixture(t, read("main.js"));
  for (const file of ["nested.js", "caret.js", "paint.js"]) write(file, read(file));
  const source = join(dirname(output), "source-only");
  transpileFile(entry, source);
  assert.equal(existsSync(join(source, "target")), false);

  await t.test("runs nested scrolling, caret follow, and repaint checks", { skip: !cargoAvailable }, async () => {
    const build = await compileFile(entry, output);
    const result = spawnSync(build.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(result.error);
    assert.equal(result.status, 42, result.stderr || result.stdout);
    assert.equal(result.stdout.trim(), "42");
  });
});
