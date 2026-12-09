import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("source-only top-level await checks operand types and lexical boundaries", () => {
  const start = 'import { resolved } from "jayess:async"; const score = await resolved(42);';
  const source = `${start} function main() { return score; }`;
  assert.match(transpile(source), /jayess_run_local\(Box::pin\(async/u);
  assert.equal(transpile(source), transpile(source));
  assert.throws(() => transpile("const value = await 42;"), /Await requires an async task/u);
  assert.throws(() => transpile(`${start} const later = () => await resolved(score);`), /Await requires an async function body/u);
  assert.throws(() => transpile(`${start} class Config { static score = await resolved(42); }`),
    /Await requires an async function body/u);
});

test("top-level await preserves cycle diagnostics before writing output", (t) => {
  const { entry, output, write } = fixture(t, 'import "./dependency.js";');
  write("dependency.js", 'import "./entry.js"; import { resolved } from "jayess:async"; await resolved(null);');
  assert.throws(() => transpileFile(entry, output), /Circular import/u);
  assert.equal(existsSync(output), false);
});

test("awaited dependencies settle once, in source order, before their importers", async (t) => {
  const probe = new URL("../custom-test/module-await/src/", import.meta.url);
  const read = (name) => readFileSync(new URL(name, probe), "utf8");
  const { entry, output, write } = fixture(t, read("main.js"));
  for (const file of ["config.js", "left.js", "right.js"]) write(file, read(file));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const sources = ({ entryPath }) => {
    const directory = dirname(entryPath);
    return readdirSync(directory).sort().map((file) => [file, readFileSync(join(directory, file), "utf8")]);
  };

  await t.test("the native build matches source-only output and runs", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output);
    assert.deepEqual(sources(compiled), sources(generated));
    assert.deepEqual(readFileSync(compiled.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
});

test("an uncaught awaited rejection stops the importer and the entry function", { skip: !cargoAvailable }, async (t) => {
  const { entry, output, write } = fixture(t, `
    import "./dependency.js";
    import { print } from "jayess:console";
    print("importer");
    function main() { print("main"); return 42; }
  `);
  write("dependency.js", 'import { rejected } from "jayess:async"; await rejected("invalid configuration");');
  const { executablePath } = await compileFile(entry, output);
  const run = spawnSync(executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 1);
  assert.equal(run.stdout, "");
  assert.match(run.stderr, /Uncaught Jayess exception: invalid configuration/u);
});
