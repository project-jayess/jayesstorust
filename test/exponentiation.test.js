import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("exponentiation requires numeric operands and parentheses around a unary base", () => {
  assert.throws(() => transpile("function main() { return (-2) ** true; }"), /Operator operands require number/u);
  assert.throws(() => transpile("function main() { return -2 ** 2; }"), /Parenthesize a unary expression/u);
});

test("exponentiation preserves precedence and operand evaluation order", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/exponentiation/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
