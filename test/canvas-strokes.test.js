import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

for (const [probe, module] of [
  ["canvas-strokes", "drawing"],
  ["canvas-state", "state"],
  ["canvas-clip-stack", "state"],
  ["canvas-paths", "paths"],
  ["canvas-curves", "curves"],
]) test(`${probe} emits a Skia project and draws off screen`, async (t) => {
  const source = readFileSync(new URL(`../custom-test/${probe}/src/main.js`, import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  const rust = readFileSync(generated.entryPath, "utf8");
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.ok(rust.includes(`mod jayess_canvas_${module};`));

  await t.test("native pixel checks", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output);
    assert.equal(readFileSync(compiled.entryPath, "utf8"), rust);
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
});

test("canvas paths diagnose a malformed point before emitting Rust", (t) => {
  const { entry, output } = fixture(t, `
    import * as canvas from "jayess:canvas";
    function main() {
      const surface = canvas.create(8, 8);
      canvas.drawPolyline(surface, [{ x: 1 }, { x: 2, y: 3 }], { red: 0, green: 0, blue: 0, alpha: 1 });
      return 0;
    }
  `);
  assert.throws(() => transpileFile(entry, output), /requires a number 'y' field/);
  assert.equal(existsSync(output), false);
});
