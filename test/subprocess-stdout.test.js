import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("stdout helpers reuse command checks and retain the JSON runtime when needed", () => {
  const source = (name, args) => `import { ${name} } from "jayess:subprocess";
    function main() { ${name}(${args}); return 0; }`;
  assert.throws(() => transpile(source("runBytesSync", '"tool", [42]')), /array of strings/u);
  assert.throws(() => transpile(source("runJson", '"tool", [], { timeoutMillis: "fast" }')), /Invalid subprocess option/u);
  assert.match(transpile(source("runJson", '"tool", [], { timeoutMillis: 20 }')), /fn _jayess_read_json\(/u);
  assert.match(transpile(source("runJsonSync", '"tool", []')), /fn _jayess_read_json\(/u);
  assert.doesNotMatch(transpile(source("runBytesSync", '"tool", []')), /fn _jayess_read_json\(/u);
});

test("stdout helpers return text, raw bytes, or JSON across compiler modes", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/subprocess-stdout/", import.meta.url);
  const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", probe)) };
  const { entry, output } = fixture(t, readFileSync(new URL("src/main.js", probe), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly, options);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  const compiled = await compileFile(entry, output, options);
  assert.deepEqual(readFileSync(generated.entryPath), readFileSync(compiled.entryPath));
  assert.deepEqual(readFileSync(generated.manifestPath), readFileSync(compiled.manifestPath));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr || run.stdout);
  assert.equal(run.stdout.trim(), "42");
});
