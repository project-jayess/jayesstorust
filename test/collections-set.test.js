import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("collections reject TCP listeners that retain callbacks", () => {
  assert.throws(() => transpile(`
    import * as net from "jayess:net";
    import * as set from "jayess:collections/set";
    function main() {
      const listener = net.listen("127.0.0.1", 0, (socket) => { net.close(socket); });
      set.fromValues([listener]);
      return 0;
    }
  `), /Set construction requires an array/u);
});

test("sets diagnose unsupported members during transpilation", () => {
  assert.throws(() => transpile(`
    import { fromValues } from "jayess:collections/set";
    function main() { fromValues([{ bad: 1 }]); return 0; }
  `), /Set construction requires an array/u);
});

for (const [probe, description] of [
  ["collections-set", "preserve insertion order and input identity"],
  ["collections-set-identity", "compare byte buffers by identity across set operations"],
]) test(`native sets ${description}`, { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL(`../custom-test/${probe}/src/main.js`, import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.doesNotMatch(readFileSync(generated.manifestPath, "utf8"), /\[dependencies\]/u);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
