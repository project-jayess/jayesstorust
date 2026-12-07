import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("terminal cursor coordinates require numeric arguments", () => {
  assert.throws(() => transpile(`
    import { cursorTo } from "jayess:terminal";
    function main() { cursorTo("1", 2); return 0; }
  `), /require.*number/u);
});

test("terminal helpers preserve plain text and read dimensions from the environment", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/terminal/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  const rust = readFileSync(compiled.entryPath, "utf8");
  assert.equal(readFileSync(generated.entryPath, "utf8"), rust);
  assert.equal(transpile(source), rust);
  for (const [mode, lines] of [["configured", "24"], ["invalid", "0"], ["invalid", ""]]) {
    const run = spawnSync(compiled.executablePath, [], {
      encoding: "utf8", timeout: 10000,
      env: { ...process.env, JAYESS_TERMINAL_PROBE: mode, COLUMNS: "80", LINES: lines },
    });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  }
});
