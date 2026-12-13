import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { stageCalendar } from "../custom-test/gui-calendar/stage.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("calendar pickers share bounds, ranges, locale, and typed and keyboard validation", { skip: !cargoAvailable }, async (t) => {
  const { output } = fixture(t, "");
  const root = dirname(output);
  const entry = stageCalendar(root);
  const sourceOnly = join(root, "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const built = await compileFile(entry, output);
  assert.deepEqual(readFileSync(generated.entryPath), readFileSync(built.entryPath));
  const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr || run.stdout);
});
