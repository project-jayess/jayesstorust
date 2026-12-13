import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { runStandalone } from "./helpers/standalone.js";

const probe = new URL("../custom-test/standalone-rust-discovery/", import.meta.url);

test("standalone Cargo discovery reads local Rust signatures before building", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  const entry = fileURLToPath(new URL("src/main.js", probe));
  const cargo = fileURLToPath(new URL("Cargo.toml", probe));
  const emptyPath = join(work, "empty-path");
  mkdirSync(emptyPath);
  const pathKey = Object.keys(process.env).find((key) => key.toUpperCase() === "PATH") ?? "PATH";
  const env = { ...process.env, [pathKey]: emptyPath };
  const source = join(work, "source-only");
  const emitted = runStandalone(compiler, [entry, source], 0, env);
  assert.equal(existsSync(join(source, "target")), false);
  const [, program] = runStandalone(compiler, [entry, join(work, "regen"), output], 0).split(/\r?\n/u);
  assert.deepEqual(readFileSync(emitted), readFileSync(join(output, "src/main.rs")));
  assert.equal(runStandalone(program, [], 42, env), "42");

  const rejected = join(work, "rejected");
  for (const [name, pattern] of [
    ["unsupported", /Unsupported Rust parameter type '&str'/u],
    ["conditional", /conditional Rust signatures require an explicit signature/u],
    ["missing", /Missing Rust signature for 'missing'/u],
  ]) {
    const invalid = write("invalid.js", `import { ${name} } from "rust:lookup";`);
    assert.match(runStandalone(compiler, [invalid, rejected, "", "", cargo], 1, env), pattern);
    assert.equal(existsSync(rejected), false);
  }
});
