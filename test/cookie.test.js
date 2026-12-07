import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("cookie serialization checks option names and types", () => {
  const source = 'import { serialize } from "jayess:cookie"; function main() { serialize("id", "42", OPTION); return 0; }';
  assert.throws(() => transpile(source.replace("OPTION", '{ security: true }')), /Unknown cookie option 'security'/u);
  assert.throws(() => transpile(source.replace("OPTION", '{ secure: "yes" }')), /'secure'.*require boolean/u);
});

test("native cookie helpers parse and format checked headers", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/cookie/src/main.js", import.meta.url), "utf8");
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
