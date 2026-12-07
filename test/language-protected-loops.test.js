import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("replays loop and switch transfers after nested cleanup", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/language-protected-loops/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const rust = transpile(source);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(compiled.entryPath, "utf8"), rust);
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
  assert.equal(run.stderr, "");
});

test("does not resolve loop targets across a Jayess function", () => {
  assert.throws(() => transpile("function main() { while (true) { const f = () => { break; }; } }"),
    /requires an enclosing loop/u);
});
