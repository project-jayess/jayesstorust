import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { test } from "node:test";
import { transpileFile } from "jayesstorust";
import { fixture } from "./helpers/fixture.js";

test("file API options override the project's Jayess settings", (t) => {
  const { entry, output, write } = fixture(t, "export function answer() { return 42; } function main() { return answer(); }");
  write("package.json", '{"jayess":{"projectKind":"shared-library","catchExportErrors":true}}');
  const library = transpileFile(entry, output);
  assert.equal(basename(library.entryPath), "lib.rs");
  assert.equal(basename(library.headerPath), "jayess.h");

  const executable = transpileFile(entry, join(dirname(output), "executable"), {
    projectKind: "auto",
    catchExportErrors: false,
  });
  assert.equal(basename(executable.entryPath), "main.rs");
  assert.equal(executable.headerPath, undefined);
});

test("local Rust crate paths in package settings resolve from that manifest", (t) => {
  const source = 'import { score } from "rust:scores"; function main() { return score(); }';
  const { entry, output, write } = fixture(t, source);
  const packageJson = write("settings/package.json", JSON.stringify({
    jayess: { rustCrates: { scores: { path: "../native-scores", functions: { score: 0 } } } },
  }));
  write("native-scores/Cargo.toml", '[package]\nname = "scores"\nversion = "0.1.0"\n');
  const generated = transpileFile(entry, output, { packageJson });
  const manifest = readFileSync(generated.manifestPath, "utf8");
  assert.ok(manifest.includes(`path = ${JSON.stringify(join(dirname(output), "native-scores"))}`));
});

test("direct options apply when the selected package manifest is absent", (t) => {
  const { entry, output } = fixture(t, "export function answer() { return 42; }");
  const project = transpileFile(entry, output, {
    packageJson: join(dirname(output), "optional", "package.json"),
    projectKind: "shared-library",
  });
  assert.equal(basename(project.entryPath), "lib.rs");
  assert.equal(basename(project.headerPath), "jayess.h");
});
