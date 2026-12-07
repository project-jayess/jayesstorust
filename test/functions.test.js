import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("reports signature, return-path and operand errors before emission", () => {
  for (const [source, diagnostic] of [
    ["function main(x) { return x; }", /must have no parameters/u],
    ["function main() { return missing(1); }", /Unknown function 'missing'/u],
    ["function twice(x) { return x * 2; } function main() { return twice(); }", /Operator operands require number values, got null/u],
    ["function main() { const f = 1; return f(); }", /is not callable/u],
    ["function main() { if (true) { return 42; } }", /entry function must return a number/u],
    ["function main() { return true; }", /entry function must return a number/u],
    ["function main() { return true + 42; }", /Operator operands require number/u],
    ["function main() { var x = true; x = [1]; return 42; }", /Assignments to this binding require boolean/u],
    ["function main() { const f = function() { return true; }; return f(); }", /entry function must return a number/u],
    ["function main() { var f = function() { return 1; }; const g = function() { return f(); }; return g(); }",
      /Mutable function captures/u],
    ["function main() { break; return 1; }", /requires an enclosing loop/u],
    ["function main() { while (true) { const fn = function() { continue; return 1; }; } return 1; }",
      /requires an enclosing loop/u],
    ["function main() { const x = { a: 1 }; return x.b; }", /Unknown object field 'b'/u],
    ["function main() { const x = { a: 1, a: 2 }; return x.a; }", /Duplicate object field 'a'/u],
  ]) assert.throws(() => transpile(source), diagnostic);
});

for (const probe of ["functions", "conditionals", "ownership", "closures", "loops", "objects"]) {
  test(`compiles and runs the ${probe} probe`, { skip: !cargoAvailable }, async (t) => {
    const code = readFileSync(new URL(`../custom-test/${probe}/src/main.js`, import.meta.url), "utf8");
    const { entry, output } = fixture(t, code);
    const build = await compileFile(entry, output);
    assert.equal(readFileSync(build.entryPath, "utf8"), transpile(code));
    const run = spawnSync(build.executablePath);
    assert.ifError(run.error);
    assert.equal(run.status, 42);
  });
}
