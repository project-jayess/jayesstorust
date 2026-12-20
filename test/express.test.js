import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { verifyExpress } from "../custom-test/express/probe.js";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe } from "./helpers/standalone.js";

const source = new URL("../custom-test/express/src/", import.meta.url);
const read = (name) => readFileSync(new URL(name, source), "utf8");

test("Express source-only and native builds serve the same application", async (t) => {
  const { entry, output, write } = fixture(t, read("main.js"));
  for (const name of readdirSync(source).filter((name) => name !== "main.js")) write(name, read(name));
  const work = dirname(output);
  const generated = transpileFile(entry, join(work, "source-only"));
  assert.equal(existsSync(join(work, "source-only", "target")), false);

  await t.test("Node compiler", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output);
    assert.deepEqual(readFileSync(generated.entryPath), readFileSync(built.entryPath));
    assert.deepEqual(readFileSync(generated.manifestPath), readFileSync(built.manifestPath));
    await verifyExpress(built.executablePath);
  });

  await t.test("standalone compiler", { skip: !cargoAvailable }, async () => {
    const { executablePath: compiler } = await buildConsumer(work);
    const executable = buildStandaloneProbe(compiler, entry, join(work, "standalone-source"), join(work, "standalone-build"));
    await verifyExpress(executable);
  });
});
