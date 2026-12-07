import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const source = readFileSync(new URL("../custom-test/bytes-secure-equals/src/main.js", import.meta.url), "utf8");

test("adds subtle only for code that calls secureEquals", (t) => {
  const { entry, output, write } = fixture(t, source);
  const project = transpileFile(entry, output);
  assert.match(readFileSync(project.manifestPath, "utf8"), /package = "subtle", version = "=2\.6\.1"/u);
  assert.equal(existsSync(join(output, "target")), false);
  assert.throws(() => transpile(source), /subtle.*transpileFile/u);

  const unused = 'import { secureEquals } from "jayess:bytes"; function main() { return 0; }';
  assert.doesNotThrow(() => transpile(unused));
  const unusedProject = transpileFile(write("unused.js", unused), join(output, "..", "unused"));
  assert.doesNotMatch(readFileSync(unusedProject.manifestPath, "utf8"), /subtle/u);
});

test("compares equal, different, and empty byte values in a native build", { skip: !cargoAvailable }, async (t) => {
  const { entry, output } = fixture(t, source);
  const compiled = await compileFile(entry, output);
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
  assert.equal(run.stderr, "");
});
