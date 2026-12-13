import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { stageControls } from "../custom-test/gui-controls/stage.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const read = (file) => readFileSync(new URL(file, new URL("../custom-test/gui-controls/src/", import.meta.url)), "utf8");

test("reusable controls handle pointer input, tab traversal, and scrolling", { skip: !cargoAvailable }, async (t) => {
  const { entry, output, write } = fixture(t, read("main.js"));
  write("view.js", read("view.js"));
  const root = dirname(output);
  stageControls(root);
  const sourceOnly = join(root, "source-only");
  transpileFile(entry, sourceOnly);
  assert.ok(!existsSync(join(sourceOnly, "target")));
  const { executablePath } = await compileFile(entry, output);
  const run = spawnSync(executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr || run.stdout);
});
