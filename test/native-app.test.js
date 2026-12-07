import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("a native app sends a TCP request through a background file write and child process", { skip: !cargoAvailable }, async (t) => {
  const source = new URL("../custom-test/native-app/src/", import.meta.url);
  const { entry, output, write } = fixture(t, readFileSync(new URL("main.js", source), "utf8"));
  write("request.js", readFileSync(new URL("request.js", source), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  assert.deepEqual(readFileSync(compiled.manifestPath), readFileSync(generated.manifestPath));
  const generatedFiles = readdirSync(join(sourceOnly, "src")).sort();
  assert.deepEqual(readdirSync(join(output, "src")).sort(), generatedFiles);
  for (const file of generatedFiles) {
    assert.deepEqual(readFileSync(join(output, "src", file)), readFileSync(join(sourceOnly, "src", file)));
  }
  const scratch = join(dirname(output), "request scratch");
  mkdirSync(scratch);
  const run = spawnSync(compiled.executablePath, ["--scratch", scratch], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
  assert.deepEqual(readdirSync(scratch), []);
});
