import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("pipeline controls check option shapes and types before emission", () => {
  const check = (options) => transpile(`
    import { runPipelineSync } from "jayess:subprocess";
    function main() { runPipelineSync([{ executable: "tool", args: [] }], 42, ${options}); return 0; }
  `);
  assert.throws(() => check("42"), /Pipeline options require a fixed object/u);
  assert.throws(() => check('{ timeoutMillis: "soon" }'), /Invalid pipeline option 'timeoutMillis'/u);
  assert.throws(() => check("{ cancellationToken: null }"), /Invalid pipeline option 'cancellationToken'/u);
  assert.throws(() => check('{ cwd: "." }'), /Invalid pipeline option 'cwd'/u);
  assert.doesNotThrow(() => check("{ timeoutMillis: 42 }"));
});

test("scheduled cancellation stops an active pipeline and deadlines apply across stages", { skip: !cargoAvailable }, async (t) => {
  const probe = new URL("../custom-test/subprocess-pipeline/", import.meta.url);
  const read = (file) => readFileSync(new URL(file, probe), "utf8");
  const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", probe)) };
  const { entry, output, write } = fixture(t, read("src/controls.js"));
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
  assert.equal(run.status, 42, run.stderr || run.stdout);
  assert.equal(run.stdout.trim(), "42");
});
