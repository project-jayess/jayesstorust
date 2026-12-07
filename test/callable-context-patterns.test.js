import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("specializes typed worker callables with defaults, rest, and computed keys", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/callable-context-patterns/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(compiled.entryPath, "utf8"), transpile(source));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
  assert.equal(run.stderr, "");
});

test("uses the expected event shape for an inline callback pattern", (t) => {
  const { entry, output } = fixture(t, `
    import * as window from "jayess:window";
    import { print } from "jayess:console";
    function main() {
      const view = window.create({ title: "Patterns", width: 32, height: 32 });
      const key = "type";
      window.dispatchEvents(view, ({ [key]: kind = "", ...rest }, ...unused) => { print(kind === ""); });
      return 0;
    }
  `);
  const project = transpileFile(entry, output);
  assert.match(readFileSync(project.entryPath, "utf8"), /dispatch_events\(/u);
  assert.equal(existsSync(join(output, "target")), false);
});

test("rejects required callback parameters absent from the expected signature", () => {
  assert.throws(() => transpile(`
    import { spawn } from "jayess:thread";
    function work(required, ...rest) { return required; }
    function main() { spawn(work, []); return 0; }
  `), /cannot accept the expected 0 arguments/u);
});
