import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const source = readFileSync(new URL("../custom-test/generator-scene-markup/src/main.js", import.meta.url), "utf8");

test("suspending markup preserves interpolation checks and the expression path limit", () => {
  const program = (markup) => `function* scene() { return ${markup}; } function main() { scene(); return 42; }`;
  assert.throws(() => transpile(program('<scene name={<pixel/>} width={(yield "width") ?? 42}/>')),
    /Markup cannot be used as an XML attribute value/u);
  assert.throws(() => transpile(program('<scene name={(yield "name") ?? "image"}>{(yield "child") ?? "label"}</scene>')),
    /one yield per path/u);
});

test("markup attributes, children, and props resume in source order", { skip: !cargoAvailable }, async (t) => {
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.equal(readFileSync(generated.entryPath, "utf8"), transpile(source));

  const compiled = await compileFile(entry, output);
  assert.deepEqual(readFileSync(generated.entryPath), readFileSync(compiled.entryPath));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr || run.stdout);
  assert.equal(run.stdout.trim(), '<scene><first label="A &amp; B" width="42"/>' +
    '<child>&lt;sample&gt; &amp; done</child><prefix>&lt;start&gt;</prefix><original>earlylate</original></scene>');
});
