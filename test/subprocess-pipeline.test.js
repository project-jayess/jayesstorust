import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { setTimeout } from "node:timers/promises";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

async function waitFor(predicate) {
  const deadline = performance.now() + 5000;
  while (!predicate()) {
    assert.ok(performance.now() < deadline, "Timed out waiting for subprocess state");
    await setTimeout(10);
  }
}

async function verifyDrop(executable, cwd) {
  const parent = spawn(executable, ["--probe-drop"], { cwd, stdio: "ignore" });
  const closed = once(parent, "close");
  try {
    await waitFor(() => existsSync(join(cwd, "pipeline-dropped.flag")));
    const pid = Number(readFileSync(join(cwd, "pipeline-started.flag"), "utf8"));
    assert.ok(Number.isSafeInteger(pid) && pid > 0 && pid !== parent.pid);
    await waitFor(() => {
      try { process.kill(pid, 0); return false; }
      catch (error) { if (error.code === "ESRCH") return true; throw error; }
    });
  } finally {
    writeFileSync(join(cwd, "pipeline-release.flag"), "ready");
    const [status] = await closed;
    assert.equal(status, 42);
  }
}

test("subprocess pipeline stages and limits are checked during transpilation", () => {
  const check = (args) => transpile(`
    import { runPipelineSync } from "jayess:subprocess";
    function main() { runPipelineSync(${args}); return 0; }
  `);
  assert.throws(() => check("[], 4"), /nonempty fixed array/u);
  assert.throws(() => check('[{ executable: "tool", args: [42] }], 4'), /args array of strings/u);
  assert.throws(() => check('[{ executable: "tool", args: [] }], "4"'), /Pipeline byte limit require number/u);
});

test("native subprocess pipelines preserve binary bytes and stop at failed stages", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/subprocess-pipeline/", import.meta.url);
  const read = (file) => readFileSync(new URL(file, probe), "utf8");
  const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", probe)) };
  const { entry, output, write } = fixture(t, read("src/main.js"));
  write("child.js", read("src/child.js"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly, options);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output, options);
  const rustSources = ({ entryPath }) => {
    const directory = dirname(entryPath);
    return readdirSync(directory).sort().map((file) => [file, readFileSync(join(directory, file), "utf8")]);
  };
  assert.deepEqual(rustSources(compiled), rustSources(generated));
  const run = spawnSync(compiled.executablePath, [], { cwd: dirname(output), encoding: "utf8", timeout: 15000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
  await t.test("dropping a pipeline task reaps its active child", () => verifyDrop(compiled.executablePath, dirname(output)));
});
