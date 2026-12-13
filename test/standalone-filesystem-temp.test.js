import assert from "node:assert/strict";
import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

const probe = new URL("../custom-test/standalone-filesystem-temp/src/", import.meta.url);

test("standalone projects include UUID dependencies only for referenced operations", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  const memory = write("memory.js", readFileSync(new URL("memory.js", probe)));
  const memoryProgram = runStandalone(compiler, [memory, "", join(work, "memory")], 0);
  runStandalone(memoryProgram, [], 42);

  const noUuid = write("no-uuid.js", 'import * as fs from "jayess:fs"; function main() { fs.existsSync("."); }');
  const pure = join(work, "pure");
  runStandalone(compiler, [noUuid, pure], 0);
  assert.doesNotMatch(readFileSync(join(pure, "Cargo.toml"), "utf8"), /\[dependencies\]/u);

  const source = join(work, "source-only");
  const entry = fileURLToPath(new URL("main.js", probe));
  const program = buildStandaloneProbe(compiler, entry, source, output);
  const manifest = readFileSync(join(source, "Cargo.toml"), "utf8");
  assert.deepEqual(manifest.match(/^jayess_dep_\d+ = .*package = "uuid".*$/gmu),
    ['jayess_dep_0 = { package = "uuid", version = "=1.18.1", features = ["v4"] }']);

  const scratch = join(work, "scratch");
  mkdirSync(scratch);
  const env = { ...process.env, TMP: scratch, TEMP: scratch, TMPDIR: scratch };
  assert.equal(runStandalone(program, [], 42, env), "42");
  assert.deepEqual(readdirSync(scratch), []);
});
