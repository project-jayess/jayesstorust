import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("reports invalid rest placement, immutable writes and growing recursive signatures", () => {
  for (const [source, diagnostic] of [
    ["const [a, ...rest, b] = [1, 2, 3];", /rest binding must be last/u],
    ["const { ...rest, key } = { key: 1 };", /rest binding must be last/u],
    ["const a = 1; [a] = [2];", /Cannot assign to const 'a'/u],
    ["var a = 1; [a] = [true];", /Assignments to this binding require number/u],
    ["function grow(x) { return grow([x]); } function main() { return grow(1); }",
      /Recursive calls must preserve argument types/u],
  ]) assert.throws(() => transpile(source), diagnostic);
});

test("specializes an imported function independently for unrelated argument types", { skip: !cargoAvailable }, async (t) => {
  const { entry, output, write } = fixture(t, `
    import { choose } from "./choose.js";
    function main() {
      const label = choose("ready");
      if (label === "ready") { return choose(42); }
      return 0;
    }
  `);
  write("choose.js", "export function choose(value) { return value; }");
  const { executablePath } = await compileFile(entry, output);
  const rust = readFileSync(join(output, "src", "jayess_module_1.rs"), "utf8");
  assert.match(rust, /fn jayess_fn_0\(_jayess_arg_0: std::rc::Rc<str>\)/u);
  assert.match(rust, /fn jayess_fn_0_1\(_jayess_arg_0: f64\)/u);
  const run = spawnSync(executablePath);
  assert.ifError(run.error);
  assert.equal(run.status, 42);
});

for (const probe of ["pattern-defaults", "function-parameters"]) {
  test(`transpiles and executes the ${probe} project`, { skip: !cargoAvailable }, async (t) => {
    const source = readFileSync(new URL(`../custom-test/${probe}/src/main.js`, import.meta.url), "utf8");
    const { entry, output } = fixture(t, source);
    const build = await compileFile(entry, output);
    assert.equal(readFileSync(build.entryPath, "utf8"), transpile(source));
    const run = spawnSync(build.executablePath);
    assert.ifError(run.error);
    assert.equal(run.status, 42);
  });
}
