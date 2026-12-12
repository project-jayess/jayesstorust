import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const source = "function main() { return 42; }";
const executableExtension = process.platform === "win32" ? ".exe" : "";

test("builds use the selected package version by default and honor the package opt-out", { skip: !cargoAvailable }, async (t) => {
  const { entry, output, write } = fixture(t, source);
  const packageJson = write("selected/package.json", '{"version":"1.2.3-rc.1+build.4"}');
  const built = await compileFile(entry, output, { packageJson });
  assert.equal(basename(built.executablePath), "jayess_program-1.2.3-rc.1+build.4" + executableExtension);
  const run = spawnSync(built.executablePath);
  assert.ifError(run.error);
  assert.equal(run.status, 42);

  write("package.json", '{"version":"4.5.6","jayess":{"versionedArtifacts":false}}');
  const disabled = await compileFile(entry, join(dirname(output), "disabled"));
  assert.equal(basename(disabled.executablePath), "jayess_program" + executableExtension);
});

test("rejects unsafe version suffixes before writing the project", (t) => {
  const { entry, output, write } = fixture(t, source);
  for (const version of ["1/2", "1.2.3\n"]) {
    write("package.json", JSON.stringify({ version }));
    assert.throws(() => transpileFile(entry, output), /version must be a portable artifact name suffix/u);
  }
  assert.equal(existsSync(output), false);
});

test("a missing project manifest uses defaults and produces an unversioned executable", async (t) => {
  const { entry, output, write } = fixture(t, source);
  write("package.json", '{"version":"3.4.5","jayess":{"projectKind":"shared-library"}}');
  const root = dirname(output);
  const options = { packageJson: join(root, "optional", "package.json") };
  const generated = transpileFile(entry, join(root, "source-only"), options);
  assert.equal(basename(generated.entryPath), "main.rs");
  assert.equal(generated.headerPath, undefined);

  await t.test("the executable runs under its default name", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output, options);
    assert.equal(basename(built.executablePath), "jayess_program" + executableExtension);
    const run = spawnSync(built.executablePath);
    assert.ifError(run.error);
    assert.equal(run.status, 42);
  });
});
