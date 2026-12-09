import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("a runtime class call preserves its selected key across a yielding argument", {
  skip: !cargoAvailable,
}, async (t) => {
  const source = `
    import { resolved } from "jayess:async";
    import { next } from "jayess:iterator";
    class Score { [await resolved("score")](amount) { return 19 + amount; } }
    function select(state) { state.reads = state.reads + 1; return state.key; }
    function* suspend(score, state) { yield score[select(state)]((yield 5) ?? 23); }
    function main() {
      const score = new Score();
      const state = { key: "score", reads: 0 };
      const cursor = suspend(score, state);
      if (next(cursor).value !== 5 || state.reads !== 1) { return 1; }
      state.key = "missing";
      if (next(cursor).value !== 42 || state.reads !== 1) { return 2; }
      return 42;
    }
  `;
  const rust = transpile(source);
  const { entry, output } = fixture(t, source);
  const built = await compileFile(entry, output);
  assert.equal(readFileSync(built.entryPath, "utf8"), rust);
  const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
});
