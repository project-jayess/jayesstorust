import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("retains shared scalar, aggregate, and dynamic captures of stored callbacks", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/container-callbacks/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(compiled.entryPath, "utf8"), transpile(source));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});

test("rejects an otherwise matching callback that captures its destination", () => {
  assert.throws(() => transpile(`
    import * as array from "jayess:array";
    function main() {
      const tasks = array.mutable([() => 0]);
      array.push(tasks, () => array.length(tasks));
      return 0;
    }
  `), /Resizable array writes require/u);
});
