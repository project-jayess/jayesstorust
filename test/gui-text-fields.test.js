import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { stageControls } from "../custom-test/gui-controls/stage.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("JSX text fields separate displayed glyphs from their editable value", { skip: !cargoAvailable }, async (t) => {
  const directory = new URL("../custom-test/gui-controls/src/", import.meta.url);
  const read = (file) => readFileSync(new URL(file, directory), "utf8");
  const { entry, output, write } = fixture(t, read("fields.js"));
  write("clipboard-actions.js", read("clipboard-actions.js"));
  stageControls(dirname(output));
  const sourceOnly = join(dirname(output), "source-only");
  transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const built = await compileFile(entry, output);
  const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr || run.stdout);
});
