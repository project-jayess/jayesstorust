import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone watchers and key-value stores use shared filesystem primitives", { skip: !cargoAvailable }, async (t) => {
  const { output } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  for (const name of ["watch", "kv"]) {
    const entry = fileURLToPath(new URL(`../custom-test/${name}/src/main.js`, import.meta.url));
    const source = join(work, `${name}-rust`);
    const program = buildStandaloneProbe(compiler, entry, source, join(work, `${name}-native`));
    const manifest = readFileSync(join(source, "Cargo.toml"), "utf8");
    if (name === "kv") { assert.match(manifest, /jayess_cap_std = \{ package = "cap-std", version = "=4\.0\.3"/u); }
    else { assert.doesNotMatch(manifest, /\[dependencies\]/u); }
    assert.equal(runStandalone(program, [], 42, undefined, work), "42");
  }

  const toolPath = join(work, "empty-path");
  mkdirSync(toolPath);
  const pathKey = Object.keys(process.env).find((name) => name.toUpperCase() === "PATH") ?? "PATH";
  const env = { ...process.env, [pathKey]: toolPath };
  const predicate = 'import { isStore } from "jayess:kv"; function main() { return isStore(null); }';
  const rust = runStandalone(compiler, ["--transpile-source", predicate], 0, env);
  assert.match(rust, /fn kv_isStore/u);
  assert.doesNotMatch(rust, /use jayess_cap_std/u);
  const open = 'import { open } from "jayess:kv"; function main() { open("store"); }';
  assert.match(runStandalone(compiler, ["--transpile-source", open], 1, env), /requires transpileFile\(\)/u);
});
