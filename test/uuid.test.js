import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const source = readFileSync(new URL("../custom-test/uuid/src/main.js", import.meta.url), "utf8");

test("only random UUID generation requires a Cargo project", (t) => {
  const shape = 'import { isUuid } from "jayess:uuid"; function main() { if (isUuid("no")) { return 1; } return 0; }';
  assert.doesNotMatch(transpile(shape), /jayess_uuid/u);
  assert.throws(() => transpile(source), /Cargo dependency 'uuid' requires transpileFile/u);
  const { entry, output } = fixture(t, source);
  const generated = transpileFile(entry, output);
  assert.match(readFileSync(generated.manifestPath, "utf8"), /jayess_uuid.*uuid.*1\.18\.1.*features.*v4/u);
  assert.equal(existsSync(join(output, "target")), false);
});

test("native UUID generation has the expected version and variant", { skip: !cargoAvailable }, async (t) => {
  const { entry, output } = fixture(t, source);
  const sourceOnly = transpileFile(entry, join(dirname(output), "source-only"));
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(sourceOnly.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
