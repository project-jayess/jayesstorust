import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const probe = new URL("../custom-test/http-async-handler/src/", import.meta.url);
const read = (name) => readFileSync(new URL(name, probe), "utf8");

test("a server with a task-returning handler retains the await runtime", (t) => {
  const { entry, output } = fixture(t, `
    import { resolved } from "jayess:async";
    import { close, createServer } from "jayess:http";
    function main() { close(createServer((request, reply) => resolved(null))); return 0; }
  `);
  const generated = transpileFile(entry, output);
  assert.match(readFileSync(generated.entryPath, "utf8"), /async fn jayess_await_local</u);
  assert.equal(existsSync(join(output, "target")), false);
});

test("async HTTP handlers suspend in dispatch and release a cancelled request", async (t) => {
  const { entry, output, write } = fixture(t, read("main.js"));
  for (const name of readdirSync(probe).filter((name) => name !== "main.js")) write(name, read(name));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const sources = ({ entryPath }) => {
    const directory = dirname(entryPath);
    return readdirSync(directory).sort().map((name) => readFileSync(join(directory, name)));
  };

  await t.test("native handlers can wait for a sibling or be cancelled after acceptance", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output);
    assert.deepEqual(sources(compiled), sources(generated));
    assert.deepEqual(readFileSync(compiled.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
