import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const probe = new URL("../custom-test/npm-rust-package/", import.meta.url);
const source = readFileSync(new URL("src/main.js", probe), "utf8");

function install(output) {
  const installed = join(dirname(output), "node_modules", "@jayess-probe", "math");
  cpSync(new URL("package/", probe), installed, { recursive: true });
  return installed;
}

test("uses a package-local manifest for native imports in relative modules", { skip: !cargoAvailable }, async (t) => {
  const { entry, output, write } = fixture(t, source);
  const installed = install(output);
  write("Cargo.toml", '[dependencies]\nmath = { path = "app-must-not-override-package" }\n');
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const manifest = readFileSync(generated.manifestPath, "utf8");
  assert.ok(manifest.includes(JSON.stringify(join(installed, "native"))));
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(compiled.manifestPath, "utf8"), manifest);
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});

test("reports competing sources for the same Cargo package", (t) => {
  const { entry, output, write } = fixture(t,
    'import { multiply } from "@jayess-probe/math"; import { multiply as appMultiply } from "rust:app-math"; function main() { return multiply(6, 7) + appMultiply(0, 0); }');
  install(output);
  write("Cargo.toml", '[dependencies]\napp-math = { package = "jayess-probe-math", path = "other" }\n');
  write("other/Cargo.toml", '[package]\nname = "jayess-probe-math"\nversion = "1.0.0"\n');
  write("other/src/lib.rs", "pub fn multiply(a: f64, b: f64) -> f64 { a * b }");
  assert.throws(() => transpileFile(entry, output), /Conflicting Cargo sources for Rust crate 'jayess-probe-math'/u);
  assert.equal(existsSync(output), false);
});

test("shares a Cargo dependency across app and package aliases", (t) => {
  const { entry, output, write } = fixture(t,
    'import { multiply } from "@jayess-probe/math"; import { multiply as appMultiply } from "rust:app-math"; function main() { return multiply(6, 7) + appMultiply(0, 0); }');
  install(output);
  write("Cargo.toml", '[dependencies]\napp-math = { package = "jayess-probe-math", path = "node_modules/@jayess-probe/math/native" }\n');
  const project = transpileFile(entry, output);
  const manifest = readFileSync(project.manifestPath, "utf8");
  assert.equal([...manifest.matchAll(/package = "jayess-probe-math"/gu)].length, 1);
});
