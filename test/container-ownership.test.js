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

test("rejects writes that would create a cycle through a fixed capture", () => {
  assert.throws(() => transpile(`
    import * as object from "jayess:object";
    function main() {
      const handlers = object.mutable({ run: () => 42 });
      const captured = { handlers };
      const callback = () => object.get(captured.handlers, "run")?.() ?? 0;
      object.assign(handlers, { run: callback });
      return 0;
    }
  `), /object\.assign fields require.*live capture depth/u);
});
