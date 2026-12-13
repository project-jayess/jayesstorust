import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const sample = new URL("../custom-test/standalone-rust-crate/", import.meta.url);

test("standalone Rust imports link one Cargo dependency and support source-only generation", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const root = dirname(output);
  const { executablePath: compiler } = await buildConsumer(root);
  const entry = fileURLToPath(new URL("src/main.js", sample));
  const pathKey = Object.keys(process.env).find((key) => key.toUpperCase() === "PATH") ?? "PATH";
  const emptyPath = join(root, "empty-path");
  mkdirSync(emptyPath);
  const sourceEnv = { ...process.env, [pathKey]: emptyPath };
  function run(program, args, status = 0, env) {
    const result = spawnSync(program, args, { env, encoding: "utf8", timeout: 120000 });
    assert.ifError(result.error);
    assert.equal(result.status, status, result.stderr);
    return (status === 1 ? result.stderr : result.stdout).trim();
  }

  const rustOnly = join(root, "rust-only");
  const rust = run(compiler, [entry, rustOnly], 0, sourceEnv);
  const manifest = readFileSync(join(rustOnly, "Cargo.toml"), "utf8");
  assert.equal(manifest.match(/package = "standalone-numeric-demo"/gu).length, 1);
  assert.equal(existsSync(join(rustOnly, "target")), false);
  const [second, native] = run(compiler, [entry, join(root, "project"), output]).split(/\r?\n/u);
  assert.deepEqual(readFileSync(second), readFileSync(rust));
  assert.equal(run(native, [], 42, sourceEnv), "42");

  const base = { packageName: "standalone-numeric-demo", path: fileURLToPath(new URL("native/", sample)) };
  const legacy = write("legacy/main.js", 'import { add } from "rust:arithmetic"; function main() { return add(19, 23); }');
  const configure = (arity) => write("legacy/jayess.json", JSON.stringify({ rustCrates: { arithmetic: { ...base, functions: { add: arity } } } }));
  configure(2);
  const emitted = run(compiler, [legacy, join(root, "legacy-rust")], 0, sourceEnv);
  assert.match(readFileSync(emitted, "utf8"), /::jayess_dep_0::r#add\(/u);
  const wrongKind = write("legacy/wrong.js", 'import { add } from "rust:arithmetic"; function main() { const label = "one"; return add(label, 41); }');
  const invalid = join(root, "invalid");
  assert.match(run(compiler, [wrongKind, invalid], 1, sourceEnv), /Rust argument requires number values, got string/u);
  configure(1.5);
  assert.match(run(compiler, [legacy, invalid], 1, sourceEnv), /Invalid numeric Rust signature for 'add'/u);
  assert.equal(existsSync(invalid), false);
});
