import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("TCP accept requires a listener handle", () => {
  assert.throws(() => transpile('import { accept } from "jayess:net"; function main() { accept("localhost"); return 0; }'),
    /requires a TCP listener/u);
});

test("TCP listener callbacks require cycle-safe captures", () => {
  assert.throws(() => transpile(`
    import { bind, close, listen } from "jayess:net";
    function main() {
      const listener = bind("127.0.0.1", 0);
      listen("127.0.0.1", 0, (socket) => { close(listener); });
      return 0;
    }
  `), /requires a callback with cycle-safe captures/u);
});

test("TCP listener scheduling requires a boolean option", () => {
  assert.throws(() => transpile(`
    import { listen } from "jayess:net";
    function main() { listen("127.0.0.1", 0, (socket) => {}, { scheduled: 1 }); return 0; }
  `), /optional boolean scheduled field/);
});

for (const probe of ["tcp", "tcp-cancellation", "tcp-connect-control", "tcp-listener", "tcp-scheduled-listener"]) {
  test(`native ${probe} probe connects over loopback`, { skip: !cargoAvailable }, async (t) => {
    const source = readFileSync(new URL(`../custom-test/${probe}/src/main.js`, import.meta.url), "utf8");
    const { entry, output } = fixture(t, source);
    const sourceOnly = join(dirname(output), "source-only");
    const generated = transpileFile(entry, sourceOnly);
    assert.equal(existsSync(join(sourceOnly, "target")), false);
    const compiled = await compileFile(entry, output);
    const rust = readFileSync(compiled.entryPath, "utf8");
    assert.equal(readFileSync(generated.entryPath, "utf8"), rust);
    assert.equal(transpile(source), rust);
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
}
