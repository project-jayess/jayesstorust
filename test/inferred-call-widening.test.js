import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("emits inferred scalar widening in single-source mode", () => {
  assert.doesNotThrow(() => transpile(`
    function value(flag) { if (flag) { return "ready"; } }
    function main() {
      var status = 42;
      status = value(true);
      return status === "ready" ? 42 : 1;
    }
  `));
});

test("widens captured locals through imported calls with loops and switches", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/inferred-call-widening/src/", import.meta.url);
  const read = (name) => readFileSync(new URL(name, probe), "utf8");
  const { entry, output, write } = fixture(t, read("main.js"));
  write("values.js", read("values.js"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  const compiled = await compileFile(entry, output);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
  assert.equal(run.stderr, "");
});
