import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone block arrows retain shared bindings and isolate control flow", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const root = dirname(output);
  const { executablePath: compiler } = await buildConsumer(root);
  const entry = fileURLToPath(new URL("../custom-test/standalone-closures/src/main.js", import.meta.url));
  const program = buildStandaloneProbe(compiler, entry, join(root, "rust-only"), output);
  assert.equal(runStandalone(program, [], 42), "42");

  const rejected = join(root, "rejected");
  const transfer = write("break.js", "function main() { while (true) { const next = () => { break; }; break; } }");
  assert.match(runStandalone(compiler, [transfer, rejected], 1), /Loop control requires an enclosing loop/u);
  assert.equal(existsSync(rejected), false);

  const cycle = write("slot-cycle.js", `
    function main() {
      var item = null;
      const owner = { read: () => item };
      item = owner;
      return 0;
    }
  `);
  const cyclic = buildStandaloneProbe(compiler, cycle, join(root, "cycle-rust"), join(root, "cycle-build"));
  assert.match(runStandalone(cyclic, [], 1), /Cyclic captured binding storage/u);
});
