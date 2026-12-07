import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("an assignment invalidates a type predicate fact", () => {
  assert.throws(() => transpile(`
    import * as bytes from "jayess:bytes";
    function variant(flag) { return flag ? bytes.fromUtf8("a") : "text"; }
    function main() {
      var value = variant(true);
      if (bytes.isBytes(value)) {
        value = variant(false);
        return bytes.length(value);
      }
      return 0;
    }
  `), /Arguments to 'bytes.length' require bytes/u);
});

test("type predicates narrow both branches in native code", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/type-predicate-narrowing/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
