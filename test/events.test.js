import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const source = readFileSync(new URL("../custom-test/events/src/main.js", import.meta.url), "utf8");

test("event listeners lower to Rust without invoking Cargo", (t) => {
  const { entry, output } = fixture(t, source);
  const generated = transpileFile(entry, output);
  assert.equal(existsSync(join(output, "target")), false);
  assert.match(readFileSync(generated.entryPath, "utf8"), /Rc::ptr_eq/);
});

test("event dispatch preserves order and listener identity", { skip: !cargoAvailable }, async (t) => {
  const { entry, output } = fixture(t, source);
  const compiled = await compileFile(entry, output);
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 0, run.stderr);
  assert.equal(run.stdout.trim(), "12111");
});

test("event registration rejects callbacks that capture the emitter", () => {
  assert.throws(() => transpile(`
    import * as events from "jayess:events";
    function main() {
      const emitter = events.create();
      events.on(emitter, "ready", () => { events.emit(emitter, "ready"); });
      return 0;
    }
  `), /Event listeners require cycle-safe captures/);
});
