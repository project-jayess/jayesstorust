import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile } from "jayesstorust";
import { stageLibrary } from "../custom-test/standalone-compiler/stage-library.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { runStandalone } from "./helpers/standalone.js";

test("the compiled library merges partial classes in its source, project, and native APIs", { skip: !cargoAvailable }, async (t) => {
  const source = `partial(class Counter { #start = 40; });
    function main() { const counter = new Counter(); return counter.read(); }`;
  const { entry, output, write } = fixture(t, source);
  const work = dirname(output);
  const driverSource = new URL("../custom-test/standalone-project-options/src/driver.js", import.meta.url);
  const driver = write("driver.js", readFileSync(driverSource, "utf8"));
  stageLibrary(work);
  const { executablePath: compiler } = await compileFile(driver, join(work, "compiler"));

  const packageJson = write("config/package.json", '{"jayess":{"dirs":["../lib","../lib/nested"]}}');
  write("lib/nested/read.js", "partial(class Counter { read() { return this.#start + 2; } });");
  const options = JSON.stringify({ packageJson });
  const sourceOnly = join(work, "rust-only");
  const rust = runStandalone(compiler, [entry, sourceOnly, "", options], 0);
  const program = runStandalone(compiler, [entry, "", output, options], 0);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const generated = readFileSync(rust, "utf8");
  assert.equal(generated, readFileSync(join(output, "src", "main.rs"), "utf8"));
  assert.equal(runStandalone(compiler, ["", source, "", options], 0), generated.trim());
  const direct = JSON.stringify({ dirs: [join(work, "lib")] });
  assert.equal(runStandalone(compiler, ["", source, "", direct], 0), generated.trim());
  assert.equal(runStandalone(program, [], 42), "");

  write("lib/nested/conflict.js", "\npartial(class Counter { #start = 99; });");
  const conflict = runStandalone(compiler, [entry, join(work, "rejected"), "", options], 1);
  assert.match(conflict, /conflict\.js:2:\d+: Duplicate class member '#start'/u);
  const constructors = "partial(class Test { constructor() {} }); partial(class Test { constructor() {} });";
  assert.match(runStandalone(compiler, ["", constructors], 1), /Duplicate class member 'constructor'/u);
});
