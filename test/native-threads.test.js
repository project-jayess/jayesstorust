import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

for (const probe of ["native-threads", "thread-transfer", "thread-channel", "thread-join-result"]) {
  test(`compiles and runs ${probe}`, { skip: !cargoAvailable }, async (t) => {
    const source = readFileSync(new URL(`../custom-test/${probe}/src/main.js`, import.meta.url), "utf8");
    const { entry, output } = fixture(t, source);
    const compiled = await compileFile(entry, output);
    assert.equal(readFileSync(compiled.entryPath, "utf8"), transpile(source));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
}

test("rejects closures, dynamic container arguments, and transitive module state in workers", () => {
  const source = (body) => `import { spawn } from "jayess:thread"; ${body}`;
  assert.throws(() => transpile(source("function main() { spawn(() => 42, []); return 0; }")), /named Jayess function/u);
  assert.throws(() => transpile(source('import { mutable } from "jayess:array"; function run(n) { return 0; } function main() { spawn(run, [mutable([1])]); return 0; }')), /transferable arguments/u);
  assert.throws(() => transpile(source('function run() { return () => 0; } function main() { spawn(run, []); return 0; }')), /transferable worker result/u);
  assert.throws(() => transpile(source(`
    const value = 42;
    function helper() { return value; }
    function run() { return helper(); }
    function main() { spawn(run, []); return 0; }
  `)), /Worker functions cannot access module state/u);
});

test("rejects channel handles in queued messages and mismatched message types", () => {
  const imports = 'import * as channel from "jayess:channel";';
  assert.throws(() => transpile(`${imports} channel.create({ inner: channel.create(0) });`),
    /transferable message example without handles/u);
  assert.throws(() => transpile(`${imports} const inbox = channel.create(0); channel.send(inbox, "wrong");`),
    /Channel messages require number/u);
});
