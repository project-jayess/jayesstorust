import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("unrestricted keys enforce string types and fixed-shape copy boundaries", () => {
  assert.throws(() => transpile(`function key() { return 1; } class Score { static [key()]() {} }`),
    /Computed class keys require string values/u);
  assert.throws(() => transpile(`
    function key() { return "value"; }
    class Score { [key()] = 42; }
    function main() { const score = new Score(); const copy = { ...score }; return 0; }
  `), /Object spread requires a fixed object/u);
});

test("a class declaration rejects a runtime name collision before its static block", {
  skip: !cargoAvailable,
}, async (t) => {
  const source = `
    import { print } from "jayess:console";
    function key() { return "score"; }
    class Base { [key()] = 1; }
    class Derived extends Base {
      score() { return 2; }
      static { print("unreachable"); }
    }
    function main() { return 42; }
  `;
  const { entry, output } = fixture(t, source);
  const built = await compileFile(entry, output);
  const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 1, run.stderr);
  assert.equal(run.stdout, "");
  assert.match(run.stderr, /Duplicate computed class member 'score'/u);
});
