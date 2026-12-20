import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { transpile, transpileFile } from "jayesstorust";
import { fixture } from "./helpers/fixture.js";

const source = `const member = "read";
  partial(class Counter { #start = 40; });
  function main() { const counter = new Counter(); return counter.read(); }`;

test("directory discovery is recursive, deduplicated, and configurable in all source modes", (t) => {
  const { entry, output, write } = fixture(t, source);
  const root = dirname(entry);
  const packageJson = write("configuration/package.json", '{"jayess":{"dirs":["../src","../lib","../lib/nested"]}}');
  write("src/nested/fields.js", "partial(class Counter { extra = 2; });");
  write("lib/nested/read.js", `const member = "other";
    partial(class Counter { other() {} [member]() { return this.#start + this.extra; } });
    import { unreachable } from "./missing.js";`);
  write("lib/read.jayess", "partial(class Counter { read() { return 99; } });");
  write("lib/node_modules/pkg/index.js", "partial(class Counter { read() { return 99; } });");
  const dirs = [join(root, "src"), join(root, "lib")];

  const generated = transpileFile(entry, output, { packageJson });
  assert.equal(existsSync(join(output, "target")), false);
  const rust = readFileSync(generated.entryPath, "utf8");
  assert.equal(transpile(source, { packageJson }), rust);
  assert.equal(transpile(source, { dirs }), rust);
  assert.throws(() => transpile(source), /read/u);
  assert.throws(() => transpileFile(entry, join(root, "empty"), { packageJson, dirs: [] }), /read/u);
  assert.throws(() => transpile(source, { dirs: "lib" }), /dirs must be an array/u);
  assert.throws(() => transpile(source, { dirs: [join(root, "missing")] }), /must be a directory/u);
});

test("directory conflicts retain the contributing filename and line", (t) => {
  const { entry, output, write } = fixture(t, "partial(class Counter { read() {} });");
  write("package.json", '{"jayess":{"dirs":["lib"]}}');
  write("lib/nested/conflict.js", "// Additional class part\npartial(class Counter { read() {} });");
  assert.throws(() => transpileFile(entry, output), /conflict\.js:2:\d+: Duplicate class member 'read'/u);
  assert.equal(existsSync(output), false);
});
