import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("module bindings get source diagnostics before initialization", () => {
  assert.throws(() => transpile("const initial = later; var later = 1;"), /before its declaration/u);
  assert.throws(() => transpile("const initial = 1; function main() { initial = 2; return 0; }"), /Cannot assign to const/u);
  assert.throws(() => transpile("return 1;"), /Cannot return from a module initializer/u);
});

test("rejects writes to named and namespace imports before creating output", (t) => {
  const { entry, output, write } = fixture(t, 'import { count } from "./counter.js"; count = 1;');
  write("counter.js", "export var count = 0;");
  assert.throws(() => transpileFile(entry, output), /Cannot assign to import 'count'/u);
  write("entry.js", 'import * as counter from "./counter.js"; counter.count = 1;');
  assert.throws(() => transpileFile(entry, output), /Cannot assign a namespace import/u);
  assert.equal(existsSync(output), false);
});

test("initializes shared dependencies once in source dependency order", { skip: !cargoAvailable }, async (t) => {
  const source = new URL("../custom-test/module-initialization/src/", import.meta.url);
  const code = (name) => readFileSync(new URL(name, source), "utf8");
  const { entry, output, write } = fixture(t, code("main.js"));
  for (const name of ["counter.js", "left.js", "right.js"]) write(name, code(name));
  const result = await compileFile(entry, output);
  const run = spawnSync(result.executablePath);
  assert.ifError(run.error);
  assert.equal(run.status, 42);
});

test("executes a side-effect import and retains its named initializer callees", { skip: !cargoAvailable }, async (t) => {
  const { entry, output, write } = fixture(t,
    'import "./setup.js"; import { read } from "./status.js"; function main() { return read(); }');
  write("setup.js", 'import { set } from "./status.js"; set(42);');
  write("status.js", "var status = 0; export function set(value) { status = value; return value; } "
    + "export function read() { return status; } export function unused() { return 987654; }");
  const result = await compileFile(entry, output);
  assert.ok(existsSync(result.executablePath));
  const run = spawnSync(result.executablePath);
  assert.ifError(run.error);
  assert.equal(run.status, 42);
  const src = join(output, "src");
  const text = readdirSync(src).map((name) => readFileSync(join(src, name), "utf8")).join("\n");
  assert.doesNotMatch(text, /9\.87654e\+5/u);
});
