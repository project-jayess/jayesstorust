import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const probe = new URL("../custom-test/npm-package-exports/", import.meta.url);

test("npm package exports choose exact keys, specific patterns, and available fallback sources", async (t) => {
  const source = readFileSync(new URL("src/main.js", probe), "utf8");
  const { entry, output } = fixture(t, source);
  const root = dirname(output);
  cpSync(new URL("package/", probe), join(root, "node_modules", "@jayess-probe", "scores"), { recursive: true });

  const sourceOnly = join(root, "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("the native build uses the same graph and prints 42", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output);
    function sources({ entryPath, manifestPath }) {
      const src = dirname(entryPath);
      return [readFileSync(manifestPath, "utf8"), readdirSync(src).sort().map((file) => [file, readFileSync(join(src, file), "utf8")])];
    }
    assert.deepEqual(sources(built), sources(generated));
    const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
});

test("a blocked export stays blocked even when a broader pattern matches", (t) => {
  const { entry, output } = fixture(t, 'import "@jayess-probe/scores/features/private/item.js";');
  cpSync(new URL("package/", probe), join(dirname(output), "node_modules", "@jayess-probe", "scores"), { recursive: true });
  assert.throws(() => transpileFile(entry, output), /no supported export '\.\/features\/private\/item\.js'/u);
  assert.equal(existsSync(output), false);
});

test("packages can use either a Jayess settings object or a legacy source entry", (t) => {
  const source = 'import { one } from "settings"; import { two } from "legacy"; function main() { return one() + two(); }';
  const { entry, output, write } = fixture(t, source);
  write("node_modules/settings/package.json", '{"jayess":{"projectKind":"shared-library"},"main":"./math.js"}');
  write("node_modules/settings/math.js", "export function one() { return 1; }");
  write("node_modules/legacy/package.json", '{"jayess":"./legacy.js","main":"./missing.js"}');
  write("node_modules/legacy/legacy.js", "export function two() { return 2; }");
  assert.match(readFileSync(transpileFile(entry, output).entryPath, "utf8"), /fn main\(\)/u);
});
