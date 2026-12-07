import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("single-source time helpers are deterministic and reject coercion", () => {
  const source = 'import { millis } from "jayess:time"; function main() { return millis(); }';
  const generated = transpile(source);
  assert.match(generated, /OnceLock<std::time::Instant>/u);
  assert.equal(generated, transpile(source));
  assert.throws(() => transpile('import { sleep } from "jayess:timers"; function main() { sleep("5"); return 0; }'),
    /require.*number/u);
});

test("native time helpers share a clock across modules", { skip: !cargoAvailable }, async (t) => {
  const read = (file) => readFileSync(new URL(`../custom-test/time/src/${file}`, import.meta.url), "utf8");
  const { entry, output, write } = fixture(t, read("main.js"));
  write("clock.js", read("clock.js"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
