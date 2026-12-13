import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { stageTheme } from "../custom-test/gui-theme/stage.js";
import { findVectorFont } from "../custom-test/vector-font/fixture.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const font = findVectorFont();
test("shared control styles and packed fonts align at scaled sizes", { skip: !cargoAvailable || !font }, async (t) => {
  const { output } = fixture(t, "");
  const root = dirname(output);
  const entry = stageTheme(root, font);
  const sourceOnly = join(root, "source-only");
  const emitted = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const built = await compileFile(entry, output);
  assert.deepEqual(readFileSync(emitted.entryPath), readFileSync(built.entryPath));
  const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr || run.stdout);
});
