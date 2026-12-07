import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const source = readFileSync(new URL("../custom-test/event-payloads/src/main.js", import.meta.url), "utf8");

test("typed event payloads transpile without Cargo and reach every native listener", async (t) => {
  const { entry, output } = fixture(t, source);
  const generated = transpileFile(entry, output);
  assert.equal(existsSync(join(output, "target")), false);
  await t.test("native payload dispatch", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, join(output, "../native"));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 0, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
});

test("typed event emitters reject mismatched payloads and listener arity", () => {
  const program = (statement) => `
    import * as events from "jayess:events";
    function main() {
      const emitter = events.create("", 0);
      ${statement}
      return 0;
    }
  `;
  assert.throws(() => transpile(program('events.emit(emitter, "ready", "start");')), /expects 2 payload values/);
  assert.throws(() => transpile(program('events.emit(emitter, "ready", 1, "start");')), /Event payloads require string/);
  assert.throws(() => transpile(program('events.on(emitter, "ready", () => {});')), /Callback cannot accept the expected 2 arguments/);
});
