import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const read = (file) => readFileSync(new URL(file, new URL("../custom-test/scene-handlers/src/", import.meta.url)), "utf8");

test("JSX scene handlers bind to IDs and follow the currently drawn scene", { skip: !cargoAvailable }, async (t) => {
  const { entry, output, write } = fixture(t, read("main.js"));
  write("scene.js", read("scene.js"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const built = await compileFile(entry, output);
  assert.deepEqual(readFileSync(generated.entryPath), readFileSync(built.entryPath));
  const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr || run.stdout);
});

test("JSX scene handlers require an addressable element and a callable prop", () => {
  assert.throws(() => transpile("const view = <rectangle onClick={() => null}/>;"), /require a nonempty id/u);
  assert.throws(() => transpile('const view = <rectangle id="button" onClick={42}/>;'), /require a callback/u);
  assert.throws(() => transpile("const view = <rectangle id={42} onClick={() => null}/>;"), /must be a string/u);
});
