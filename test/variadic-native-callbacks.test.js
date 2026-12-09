import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("finite runtime rest indices contribute to native callback requirements", () => {
  const source = (args) => `
    import { trim } from "jayess:string";
    import { setTimeout } from "jayess:timers";
    function main() {
      const label = (first = false, ...items) => trim(items[first ? 0 : 1]);
      setTimeout(label, 0, [${args}]);
      return 42;
    }
  `;
  assert.throws(() => transpile(source('true, "left"')), /requires at least 3 arguments, but the API supplies 2/u);
  assert.throws(() => transpile(source('true, "left", 23')), /argument 3 requires string values, got number/u);
});

test("native callback adapters preserve variadic signatures and construct fresh rest arrays", async (t) => {
  const probe = new URL("../custom-test/variadic-native-callbacks/src/main.js", import.meta.url);
  const source = readFileSync(probe, "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOutput = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOutput);
  const rust = readFileSync(generated.entryPath, "utf8");
  assert.equal(existsSync(join(sourceOutput, "target")), false);
  assert.equal(rust, transpile(source));

  await t.test("sort, iterator, and timer callbacks run natively", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output);
    assert.equal(readFileSync(built.entryPath, "utf8"), rust);
    const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
});
