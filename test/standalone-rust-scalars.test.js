import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

const sample = new URL("../custom-test/standalone-rust-scalars/", import.meta.url);

test("standalone scalar Rust signatures check types and preserve borrowed results", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const root = dirname(output);
  const { executablePath: compiler } = await buildConsumer(root);
  const example = fileURLToPath(new URL("src/main.js", sample));
  const program = buildStandaloneProbe(compiler, example, join(root, "rust-only"), output);
  assert.equal(runStandalone(program, [], 42), "42");

  const manifest = JSON.parse(readFileSync(new URL("package.json", sample), "utf8"));
  const crate = manifest.jayess.rustCrates.scalars;
  crate.path = fileURLToPath(new URL("native/", sample));
  write("package.json", JSON.stringify(manifest));
  write("bridge.js", 'import { adjust } from "rust:scalars"; export { adjust as add };');
  const wrongKind = write("kind.js", 'import * as bridge from "./bridge.js"; function main() { return bridge.add(1, false); }');
  const invalid = join(root, "invalid");
  assert.match(runStandalone(compiler, [wrongKind, invalid], 1), /Rust argument requires number values, got boolean/u);
  assert.equal(existsSync(invalid), false);

  const range = write("range.js", 'import { adjust } from "rust:scalars"; function main() { return adjust(32768, null); }');
  const rangeProgram = buildStandaloneProbe(compiler, range, join(root, "range-rust"), join(root, "range-build"));
  assert.match(runStandalone(rangeProgram, [], 1), /Rust integer argument out of range for i16/u);

  const large = write("large.js", 'import { large } from "rust:scalars"; function main() { return large(); }');
  const largeProgram = buildStandaloneProbe(compiler, large, join(root, "large-rust"), join(root, "large-build"));
  assert.match(runStandalone(largeProgram, [], 1), /Rust integer result exceeds Jayess safe integer range/u);

  const panic = write("panic.js", 'import { check } from "rust:scalars"; function main() { try { check(false); } catch { return 42; } }');
  const panicProgram = buildStandaloneProbe(compiler, panic, join(root, "panic-rust"), join(root, "panic-build"));
  assert.equal(runStandalone(panicProgram, [], 101), "");

  crate.signatures.large.result = "Option<Vec<&mut i64>>";
  write("package.json", JSON.stringify(manifest));
  assert.match(runStandalone(compiler, [large, invalid], 1), /Unsupported Rust result type/u);
  assert.equal(existsSync(invalid), false);
});
