import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("discovers project Rust crates and builds without registry access", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const entry = write("src/main.js",
    'import { multiply } from "rust:local-math"; function main() { return multiply(6, 7); }');
  write("local-math/Cargo.toml", '[package]\nname = "local-math"\nversion = "0.1.0"\nedition = "2021"\n');
  write("local-math/src/lib.rs", "pub fn multiply(a: f64, b: f64) -> f64 { a * b }");
  write("jayess.json", JSON.stringify({ rustCrates: {
    "local-math": { path: "./local-math", functions: { multiply: 2 } },
    unused: { version: "1", functions: { idle: 0 } },
  } }));
  const sourceOnly = transpileFile(entry, join(output, "source"));
  assert.doesNotMatch(readFileSync(sourceOnly.manifestPath, "utf8"), /unused/u);
  const build = await compileFile(entry, join(output, "native"));
  assert.equal(readFileSync(sourceOnly.manifestPath, "utf8"), readFileSync(build.manifestPath, "utf8"));
  const run = spawnSync(build.executablePath);
  assert.ifError(run.error);
  assert.equal(run.status, 42);
});

test("generates an explicit shared-library ABI and reports its built artifact", { skip: !cargoAvailable }, async (t) => {
  const library = readFileSync(new URL("../custom-test/shared-library/src/library.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, library);
  const options = { projectKind: "shared-library", exportParameters: {
    setWhen: ["boolean", "number"], useOptional: ["number?", "boolean?"],
    summarize: [{ data: ["number", { enabled: "boolean" }], extra: "number?" }],
    optionalRecord: [{ $nullable: { number: "number", flag: "boolean" } }, "boolean"],
  } };
  const generated = transpileFile(entry, join(output, "source"), options);
  assert.match(readFileSync(generated.manifestPath, "utf8"), /crate-type = \["cdylib"\]/u);
  assert.match(readFileSync(generated.entryPath, "utf8"), /#\[export_name = "multiply"\]\npub extern "C" fn/u);
  assert.match(readFileSync(generated.entryPath, "utf8"),
    /struct JayessReturn_pair \{ pub item_0: f64, pub item_1: u8, pub item_2: JayessOptionalNumber \}/u);
  const build = await compileFile(entry, join(output, "native"), options);
  assert.equal(readFileSync(build.entryPath, "utf8"), readFileSync(generated.entryPath, "utf8"));
  const header = readFileSync(generated.headerPath, "utf8");
  assert.equal(readFileSync(build.headerPath, "utf8"), header);
  assert.match(header, /#include <stdint.h>[\s\S]*extern "C"/u);
  assert.match(header, /uint8_t isReady\(void\);/u);
  assert.match(header, /struct JayessReturn_pair pair\(double arg_0\);/u);
  assert.match(header, /void setWhen\(uint8_t arg_0, double arg_1\);/u);
  assert.ok(existsSync(build.libraryPath));
  assert.equal(build.executablePath, undefined);
  const host = join(output, process.platform === "win32" ? "host.exe" : "host");
  const source = fileURLToPath(new URL("../custom-test/shared-library/src/host.rs", import.meta.url));
  execFileSync("rustc", ["--edition", "2021", source, "-o", host]);
  execFileSync(host, [build.libraryPath]);
});

test("rejects unsupported ABI types and undeclared Rust crates before writing", (t) => {
  const { entry, output, write } = fixture(t, 'export function message() { return () => 1; }');
  assert.throws(() => transpileFile(entry, output, { projectKind: "shared-library" }), /nullable scalar return/u);
  write("entry.js", 'import { fn } from "rust:undeclared"; function main() { return fn(); }');
  assert.throws(() => transpileFile(entry, output), /explicit rustCrates definition/u);
  assert.equal(existsSync(output), false);
});

test("validates export parameters and keeps separate ABI signatures for aliases", (t) => {
  const { entry, output } = fixture(t, "function check(value) { return value === true; } export { check as a, check as b };");
  const projectKind = "shared-library";
  assert.throws(() => transpileFile(entry, output, { projectKind, exportParameters: { a: [] } }), /requires 1 parameter types/u);
  assert.throws(() => transpileFile(entry, output, { projectKind, exportParameters: { a: [{ invalid: ["unknown"] }] } }), /fixed aggregate shapes/u);
  assert.throws(() => transpileFile(entry, output, { projectKind, exportParameters: { missing: [] } }), /Unknown shared-library export/u);
  assert.equal(existsSync(output), false);
  const project = transpileFile(entry, output, { projectKind, exportParameters: { a: ["boolean"] } });
  const rust = readFileSync(project.entryPath, "utf8");
  assert.match(rust, /export_name = "a"\]\s+pub extern "C" fn \w+\(arg_0: u8\)/u);
  assert.match(rust, /export_name = "b"\]\s+pub extern "C" fn \w+\(arg_0: f64\)/u);
});
