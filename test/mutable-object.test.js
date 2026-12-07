import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("inserts and removes scalar fields through aliases during snapshot iteration", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/mutable-object/src/main.js", import.meta.url);
  const source = readFileSync(probe, "utf8");
  const { entry, output } = fixture(t, source);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(compiled.entryPath, "utf8"), transpile(source));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});

test("rejects mutable object writes that could create ownership cycles", () => {
  assert.throws(() => transpile(`
    import { mutable, set } from "jayess:object";
    const data = mutable({ x: 1 });
    set(data, "child", data);
  `), /Mutable object writes require number/u);
});
