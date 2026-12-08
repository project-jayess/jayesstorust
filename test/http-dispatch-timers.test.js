import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("HTTP lifecycle getters require their respective native handles", () => {
  for (const [name, diagnostic] of [["state", /httpServer/u], ["getStatus", /httpReply/u]]) {
    assert.throws(() => transpile(`import { ${name} } from "jayess:http";
      function main() { ${name}(null); return 0; }`), diagnostic);
  }
});

test("HTTP dispatch includes the timer queue even without a timers import", (t) => {
  const { entry, output } = fixture(t, `
    import { createServer, dispatch } from "jayess:http";
    function main() { dispatch(createServer((request, reply) => {})); return 0; }
  `);
  const generated = transpileFile(entry, output);
  const rust = readFileSync(generated.entryPath, "utf8");
  assert.match(rust, /fn jayess_timer_next_deadline\(/u);
  assert.match(rust, /server\.recv_timeout\(/u);
  assert.equal(existsSync(join(output, "target")), false);
});

test("HTTP dispatch services timers while waiting for a request", async (t) => {
  const source = readFileSync(new URL("../custom-test/http-dispatch-timers/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("scheduled close wakes the wait and observers see the final state", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output);
    for (const key of ["entryPath", "manifestPath"]) {
      assert.deepEqual(readFileSync(generated[key]), readFileSync(built[key]));
    }
    const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
