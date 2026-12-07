import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("retains fixed aggregate aliases while inserting and removing container entries", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/container-ownership/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(compiled.entryPath, "utf8"), transpile(source));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});

test("rejects callbacks nested inside fixed records before allocating mutable storage", () => {
  assert.throws(() => transpile(`
    import { mutable } from "jayess:object";
    import { mutable as resizable, length } from "jayess:array";
    function main() {
      const captured = { numbers: resizable([() => 42]) };
      const item = mutable({ nested: { invoke: () => length(captured.numbers) } });
      return 0;
    }
  `), /safe for acyclic storage/u);
});
