import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone TCP exchanges bytes over loopback and closes shared handles", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  for (const name of ["tcp", "tcp-connect-control", "tcp-cancellation", "tcp-listener", "tcp-scheduled-listener"]) {
    const entry = fileURLToPath(new URL(`../custom-test/${name}/src/main.js`, import.meta.url));
    const source = join(work, `${name}-rust`);
    const program = buildStandaloneProbe(compiler, entry, source, join(work, `${name}-native`));
    assert.doesNotMatch(readFileSync(join(source, "Cargo.toml"), "utf8"), /\[dependencies\]/u);
    assert.equal(runStandalone(program, [], 42), "42", name);
  }

  const invalid = write("invalid.js", 'import { accept } from "jayess:net"; function main() { accept("localhost"); }');
  const rejected = join(work, "rejected");
  for (const args of [[invalid, rejected], [invalid, "", rejected]]) {
    assert.match(runStandalone(compiler, args, 1), /requires tcpListener/u);
    assert.equal(existsSync(rejected), false);
  }
});
