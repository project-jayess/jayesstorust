import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("generator expression stages preserve eager order, branch selection, and loop tests", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/generator-expression-stages/src/", import.meta.url);
  const read = (name) => readFileSync(new URL(name, probe), "utf8");
  const { entry, output, write } = fixture(t, read("main.js"));
  for (const file of ["eager.js", "control.js"]) write(file, read(file));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  const rustSources = ({ entryPath }) => {
    const directory = dirname(entryPath);
    return readdirSync(directory).sort().map((file) => [file, readFileSync(join(directory, file), "utf8")]);
  };
  assert.deepEqual(rustSources(compiled), rustSources(generated));
  const run = spawnSync(compiled.executablePath, [], { cwd: dirname(output), encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
