import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("exit code storage is emitted in single-source mode", () => {
  const source = 'import { exitCode } from "jayess:system"; function main() { exitCode(42); return 0; }';
  assert.match(transpile(source), /static _JAYESS_EXIT_STATUS/u);
});

test("system exit status is applied only after normal completion", { skip: !cargoAvailable }, async (t) => {
  const read = (file) => readFileSync(new URL(`../custom-test/system/src/${file}`, import.meta.url), "utf8");
  const { entry, output, write } = fixture(t, read("main.js"));
  write("status.js", read("status.js"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  for (const [args, status] of [[[], 42], [["fallback"], 7], [["immediate"], 9], [["exception"], 1]]) {
    const run = spawnSync(compiled.executablePath, args, { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, status, run.stderr);
    assert.equal(run.stdout.trim(), status === 42 ? "42" : "");
    if (status === 1) assert.match(run.stderr, /Uncaught Jayess exception: probe exception/u);
  }
});
