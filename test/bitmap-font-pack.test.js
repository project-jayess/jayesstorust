import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("packed bitmap fonts resolve relative to the importing source and run without an asset file", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/bitmap-font-pack/src/", import.meta.url);
  const source = readFileSync(new URL("main.js", probe), "utf8");
  const { entry, output, write } = fixture(t, 'import { main as run } from "./fonts/main.js"; function main() { return run(); }');
  write("fonts/main.js", source.replace("function main()", "export function main()"));
  write("fonts/glyphs.json", `\uFEFF${readFileSync(new URL("glyphs.json", probe), "utf8")}`);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const moduleName = "jayess_module_1.rs";
  assert.equal(readFileSync(join(dirname(generated.entryPath), moduleName), "utf8"),
    readFileSync(join(dirname(compiled.entryPath), moduleName), "utf8"));
  const run = spawnSync(compiled.executablePath, [], { cwd: dirname(output), encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});

test("packFont diagnoses dynamic paths, missing files, and invalid font headers before creating output", (t) => {
  for (const [expression, message] of [
    ["path", /require a string literal/u],
    ['"missing.json"', /Cannot package font 'missing.json'/u],
    ['"bad.ttf"', /expected a TrueType or OpenType font header/u],
  ]) {
    const { entry, output, write } = fixture(t, `import { packFont } from "jayess:font";
      const path = "missing.json"; packFont(${expression}, { name: "sample" });`);
    write("bad.ttf", "not a font");
    assert.throws(() => transpileFile(entry, output), message);
    assert.equal(existsSync(output), false);
  }
});
