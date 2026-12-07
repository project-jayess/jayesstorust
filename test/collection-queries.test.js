import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("collection queries diagnose unsupported sources during transpilation", () => {
  assert.throws(() => transpile(`
    import { indexOf } from "jayess:array";
    function main() { return indexOf("42", "2"); }
  `), /array\.indexOf requires an array or immutable sequence/u);
  assert.throws(() => transpile(`
    import { entries } from "jayess:object";
    function main() { entries([1]); return 0; }
  `), /object\.entries requires a fixed object or mutable object/u);
});

for (const probe of ["array-search", "object-enumeration"]) {
  test(`${probe} preserves value identity and query order`, { skip: !cargoAvailable }, async (t) => {
    const source = readFileSync(new URL(`../custom-test/${probe}/src/main.js`, import.meta.url), "utf8");
    const { entry, output } = fixture(t, source);
    const target = join(dirname(output), "source-only");
    const generated = transpileFile(entry, target);
    assert.equal(existsSync(join(target, "target")), false);
    assert.equal(readFileSync(generated.entryPath, "utf8"), transpile(source));
    const compiled = await compileFile(entry, output);
    assert.deepEqual(readFileSync(generated.entryPath), readFileSync(compiled.entryPath));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
}
