import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { stageControls } from "../custom-test/gui-controls/stage.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("Select keeps a keyboard-navigable popup above a moving scroll pane", { skip: !cargoAvailable }, async (t) => {
  const source = new URL("../custom-test/gui-select/src/", import.meta.url);
  const { entry, output, write } = fixture(t, readFileSync(new URL("main.js", source), "utf8"));
  write("view.js", readFileSync(new URL("view.js", source), "utf8"));
  const root = dirname(output);
  stageControls(root);
  const sourceOnly = join(root, "source-only");
  const emitted = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.equal(readFileSync(emitted.manifestPath, "utf8").match(/^roxmltree =/gmu)?.length, 1);
  const built = await compileFile(entry, output);
  assert.deepEqual(readFileSync(emitted.entryPath), readFileSync(built.entryPath));
  const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr || run.stdout);
});
