import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("templates diagnose malformed interpolation and unsupported values", () => {
  const compile = (expression) => transpile(`function main() { const text = ${expression}; return 0; }`);
  assert.throws(() => compile('`unclosed'), /Unterminated template literal/u);
  assert.throws(() => compile('`${}`'), /requires an expression/u);
  assert.throws(() => compile('`${42, 0}`'), /Expected '\}' after template interpolation/u);
  assert.throws(() => compile('`${[42]}`'), /requires a string, number, boolean, or null/u);
  assert.throws(() => compile('tag`text`'), /Tagged template literals are unsupported/u);
});

test("templates interleave with markup interpolation and diagnose markup values", () => {
  assert.doesNotThrow(() => transpile('function main() { const scene = <box label={`value ${42}`}/>; return 42; }'));
  assert.throws(() => transpile('function main() { const text = `${<box/>}`; return 42; }'),
    /requires a string, number, boolean, or null/u);
});

test("template tokens preserve arrow lookahead and normalize source line endings", () => {
  const rust = transpile('function main() { const f = (s = `a\r\nb\\\r\nc${1 < 2}`) => s; return 42; }');
  assert.match(rust, /a\\u\{a\}bc/u);
});

test("template interpolation emits deterministic Rust and evaluates values once", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/template-literals/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "answer: 42");
});
