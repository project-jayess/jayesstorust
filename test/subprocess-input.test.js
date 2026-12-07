import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("validates mutually exclusive subprocess input options", () => {
  assert.throws(() => transpile(`
    import { runSync } from "jayess:subprocess";
    import { fromUtf8 } from "jayess:bytes";
    function main() { runSync("tool", [], { stdin: "", stdinBytes: fromUtf8("") }); return 0; }
  `), /only one of stdin and stdinBytes/u);
});

test("feeds text and binary input while draining child output", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/subprocess-input/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(compiled.entryPath, "utf8"), transpile(source));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
  assert.equal(run.stderr, "");
});
