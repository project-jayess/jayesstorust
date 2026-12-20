import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { transpile, transpileFile } from "jayesstorust";
import { fixture } from "./helpers/fixture.js";

test("emits a renderer-independent window project", (t) => {
  const { entry, output } = fixture(t, `
    import * as window from "jayess:window";
    import { fromArray } from "jayess:bytes";
    function main() {
      const view = window.create({ height: 100, title: "Native window", width: 200, frame: true });
      window.present(view, fromArray([25, 50, 75, 255]), 1, 1);
      return 42;
    }
  `);
  const result = transpileFile(entry, output);
  const rust = readFileSync(result.entryPath, "utf8");
  assert.match(rust, /jayess_window::create\([^\n]*\(fields\.1\.clone\(\), fields\.2, fields\.0, fields\.3,\)/u);
  const manifest = readFileSync(result.manifestPath, "utf8");
  for (const dependency of ["winit", "softbuffer"]) {
    assert.ok(manifest.includes(`package = "${dependency}"`));
  }
  assert.doesNotMatch(manifest, /skia|sokol|wry/u);
  assert.match(rust, /jayess_window::present\(/u);
  assert.equal(existsSync(join(output, "target")), false);
});

test("keeps window dependencies out of projects that omit window calls", (t) => {
  const { entry, output } = fixture(t, 'import { create } from "jayess:window"; function main() { return 42; }');
  const result = transpileFile(entry, output);
  assert.doesNotMatch(readFileSync(result.manifestPath, "utf8"), /winit|softbuffer|skia-safe/u);
  assert.throws(() => transpile('import * as window from "jayess:window";'), /requires transpileFile/u);
});

test("validates window options before writing a project", (t) => {
  const { entry, output } = fixture(t, 'import { create } from "jayess:window"; const window = create({title: "Example", height: 100});');
  assert.throws(() => transpileFile(entry, output), /requires a number 'width' field/u);
  assert.equal(existsSync(output), false);
});
