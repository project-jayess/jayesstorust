import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("HTML builders require string children", () => {
  assert.throws(() => transpile('import { fragment } from "jayess:html"; function main() { fragment([null]); return 0; }'),
    /HTML children require an array of strings/u);
});

for (const feature of ["html", "html-sanitize"]) {
  test(`native ${feature} helpers agree with both transpile-only entry points`, { skip: !cargoAvailable }, async (t) => {
    const source = readFileSync(new URL(`../custom-test/${feature}/src/main.js`, import.meta.url), "utf8");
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
