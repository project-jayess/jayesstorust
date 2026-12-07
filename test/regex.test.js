import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const source = readFileSync(new URL("../custom-test/regex/src/main.js", import.meta.url), "utf8");

test("regex records its Cargo dependency while literal string replacement stays standalone", (t) => {
  assert.throws(() => transpile(source), /Cargo dependency 'regex' requires transpileFile/u);
  const literal = 'import { replaceAll } from "jayess:string"; function main() { replaceAll("a", "a", "b"); return 0; }';
  assert.doesNotMatch(transpile(literal), /jayess_regex/u);
  const { entry, output } = fixture(t, source);
  const generated = transpileFile(entry, output);
  assert.match(readFileSync(generated.manifestPath, "utf8"), /jayess_regex.*regex.*1\.12\.2/u);
  assert.equal(existsSync(join(output, "target")), false);
});

test("native regex helpers capture, split, and replace", { skip: !cargoAvailable }, async (t) => {
  const { entry, output } = fixture(t, source);
  const generated = transpileFile(entry, join(dirname(output), "source-only"));
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
