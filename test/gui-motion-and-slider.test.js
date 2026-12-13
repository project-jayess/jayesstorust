import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { stageControls } from "../custom-test/gui-controls/stage.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

for (const [probe, name] of [
  ["motion", "hover and press transitions resume from the current color and cancel on redraw"],
  ["sliders", "sliders share step rules for keys and pointer input through scrolled geometry"],
]) {
  test(name, { skip: !cargoAvailable }, async (t) => {
    const source = readFileSync(new URL(`../custom-test/gui-controls/src/${probe}.js`, import.meta.url), "utf8");
    const { entry, output } = fixture(t, source);
    const root = dirname(output);
    stageControls(root);
    const sourceOnly = join(root, "source-only");
    const generated = transpileFile(entry, sourceOnly);
    assert.equal(existsSync(join(sourceOnly, "target")), false);
    const built = await compileFile(entry, output);
    assert.deepEqual(readFileSync(generated.entryPath), readFileSync(built.entryPath));
    const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
  });
}
