import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("async composition checks task, message and callback types", () => {
  assert.throws(() => transpile('import { rejected } from "jayess:async"; function main() { rejected(42); return 0; }'),
    /Async rejection messages require string/u);
  assert.throws(() => transpile('import { catchError } from "jayess:async"; function main() { catchError(42, e => e); return 0; }'),
    /async\.catchError requires an async task/u);
  assert.throws(() => transpile(`
    import { catchError, resolved } from "jayess:async";
    function main() {
      const double = value => value * 2;
      catchError(resolved(42), double);
      return 0;
    }
  `), /async\.catchError requires a callback accepting a string/u);
});

test("native async composition preserves task results across recovery and cleanup", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/async-composition/src/", import.meta.url);
  const { entry, output, write } = fixture(t, readFileSync(new URL("main.js", probe), "utf8"));
  write("recovery.js", readFileSync(new URL("recovery.js", probe), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  const files = readdirSync(join(sourceOnly, "src")).sort();
  assert.deepEqual(readdirSync(join(output, "src")).sort(), files);
  for (const file of files) {
    assert.deepEqual(readFileSync(join(sourceOnly, "src", file)), readFileSync(join(output, "src", file)));
  }
  assert.deepEqual(readFileSync(generated.manifestPath), readFileSync(compiled.manifestPath));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
