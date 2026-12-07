import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

function rustFiles(output) {
  const directory = join(output, "src");
  return readdirSync(directory).map((name) => readFileSync(join(directory, name), "utf8")).join("\n");
}

test("resolves named imports and emits only transitive callees in dependency files", (t) => {
  const { entry, output, write } = fixture(t, 'import { add as plus } from "./math.js"; function main() { return plus(40); }');
  write("math.js", "export function add(x) { return helper(x); } function helper(x) { return x + 2; } export function unused() { return 987654; }");
  transpileFile(entry, output);
  const rust = rustFiles(output);
  assert.match(rust, /pub\(crate\) fn jayess_fn_0/u);
  assert.match(rust, /pub\(crate\) fn jayess_fn_1/u);
  assert.doesNotMatch(rust, /9\.87654e\+5/u);
  assert.equal(existsSync(join(output, "target")), false);
});

test("loads scoped package exports and preserves default, namespace and side-effect imports", { skip: !cargoAvailable }, async (t) => {
  const { entry, output, write } = fixture(t, `
    import pick, { extra } from "@probe/math/calc";
    import * as api from "./facade.js";
    import "./setup.js";
    function main() { return pick(5) + extra() + api.two(); }
  `);
  write("node_modules/@probe/math/package.json", JSON.stringify({ exports: { "./calc": { jayess: "./calc.js" } } }));
  write("node_modules/@probe/math/calc.js", "export default function(x) { return 8 * x; } export function extra() { return 0; } export function unused() { return 876543; }");
  write("facade.js", 'export * from "./numbers.js";');
  write("numbers.js", "export function two() { return 2; }");
  write("setup.js", "function setup() { return 765432; }");
  const build = await compileFile(entry, output);
  const run = spawnSync(build.executablePath);
  assert.ifError(run.error);
  assert.equal(run.status, 42);
  const rust = rustFiles(output);
  assert.match(rust, /8\.76543e\+5/u);
  assert.match(rust, /7\.65432e\+5/u);
});

test("diagnoses missing exports, cycles and string-only dependencies", (t) => {
  assert.throws(() => transpile('import "./setup.js";'), /Static dependencies require transpileFile/u);
  const { entry, output, write } = fixture(t, 'import { n } from "./numbers.js"; function main() { return n(); }');
  write("numbers.js", "export function two() { return 2; }");
  assert.throws(() => transpileFile(entry, output), /has no export 'n'/u);
  write("numbers.js", 'import "./entry.js"; export function n() { return 2; }');
  assert.throws(() => transpileFile(entry, output), /Circular import/u);
  assert.equal(existsSync(output), false);
});
