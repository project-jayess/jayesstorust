import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const sample = fileURLToPath(new URL("../custom-test/standalone-loops/src/main.js", import.meta.url));

test("standalone loop transfers preserve epilogues, nested exits, and header scope", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const root = dirname(output);
  const { executablePath: compiler } = await buildConsumer(root);
  const run = spawnSync(compiler, [sample, join(root, "rust-only"), output], { encoding: "utf8", timeout: 120000 });
  assert.ifError(run.error);
  assert.equal(run.status, 0, run.stderr);
  const [source, executable] = run.stdout.trim().split(/\r?\n/u);
  assert.deepEqual(readFileSync(source), readFileSync(join(output, "src", "main.rs")));
  const native = spawnSync(executable, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(native.error);
  assert.equal(native.status, 42, native.stderr);
  assert.equal(native.stdout.trim(), "42");

  const rejected = join(root, "rejected");
  const scoped = write("scoped.js", "function main() { for (var index = 0; index < 1; index++) {} return index; }");
  const bad = spawnSync(compiler, [scoped, rejected], { encoding: "utf8", timeout: 10000 });
  assert.ifError(bad.error);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /Unknown binding 'index'/u);
  assert.equal(existsSync(rejected), false);
});
