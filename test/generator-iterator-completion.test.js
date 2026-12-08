import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("mixing a generator cursor into a range or chain removes storage safety", () => {
  for (const cursor of ["flag ? safe : other", "safe || other", "chain(safe, other)"]) {
    assert.throws(() => transpile(`
      import { chain, range } from "jayess:iter";
      import { completion } from "jayess:iterator";
      function* values() { yield 42; }
      function check(flag) {
        const safe = range(0, 1, 1);
        const other = values();
        completion(other, ${cursor});
      }
      function main() { check(true); return 0; }
    `), /cycle-safe iterator as its shape example/u);
  }
});

test("a captured range binding cannot acquire a generator that refers to it", () => {
  assert.throws(() => transpile(`
    import { range } from "jayess:iter";
    function main() {
      var cursor = range(0, 1, 1);
      const create = function* () { yield 1; return cursor; };
      cursor = create();
      return 0;
    }
  `), /Assignments to this binding require iterator of number with cycle-safe storage/u);
});

test("generator completion retains a chain of range and Rust cursors by identity", async (t) => {
  const probe = new URL("../custom-test/generator-iterator-completion/", import.meta.url);
  const options = { cargoManifest: fileURLToPath(new URL("Cargo.toml", probe)) };
  const { entry, output } = fixture(t, readFileSync(new URL("src/main.js", probe), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly, options);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("the returned handle resumes at the original cursor position", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output, options);
    for (const key of ["entryPath", "manifestPath"]) {
      assert.deepEqual(readFileSync(built[key]), readFileSync(generated[key]));
    }
    const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
