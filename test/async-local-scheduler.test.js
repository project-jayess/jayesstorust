import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("local async scheduling stays dependency-free and checks batch entries", () => {
  const source = `
    import { allSettledConcurrent, resolved, waitSync } from "jayess:async";
    async function value() { return await resolved(42); }
    function main() {
      const [result] = waitSync(allSettledConcurrent([value()]));
      return result.value ?? 1;
    }
  `;
  const rust = transpile(source);
  assert.match(rust, /jayess_await_local\(.*\)\.await/u);
  assert.doesNotMatch(rust, /fn jayess_timer_schedule/u);
  assert.throws(() => transpile(source.replace("[value()]", "[42]")), /requires async tasks in every slot/u);
});

test("local batches emit and run heterogeneous tasks with suspended cleanup", async (t) => {
  const probe = new URL("../custom-test/async-local-scheduler/src/", import.meta.url);
  const read = (name) => readFileSync(new URL(name, probe), "utf8");
  const { entry, output, write } = fixture(t, read("main.js"));
  write("bodies.js", read("bodies.js"));
  write("cancellation.js", read("cancellation.js"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const sources = ({ entryPath }) => {
    const directory = dirname(entryPath);
    return readdirSync(directory).sort().map((name) => readFileSync(join(directory, name), "utf8"));
  };

  await t.test("a later task and a timer release a waiting worker", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output);
    assert.deepEqual(sources(compiled), sources(generated));
    assert.deepEqual(readFileSync(compiled.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
