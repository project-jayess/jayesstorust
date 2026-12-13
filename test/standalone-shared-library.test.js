import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { buildLibraryProbe, libraryEntry } from "../custom-test/standalone-shared-library/probe.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { runStandalone } from "./helpers/standalone.js";

test("standalone shared libraries emit a C header and handle native calls", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  const { headerPath } = buildLibraryProbe(compiler, work);
  const header = readFileSync(headerPath, "utf8");
  assert.match(header, /struct JayessStatus_guarded guarded\(uint8_t arg_0, struct JayessOptionalNumber arg_1\);/u);
  assert.match(header, /struct JayessStatus_store \{\s*uint8_t ok;\s*struct JayessOwnedBuffer error;/u);
  if (spawnSync("clang", ["--version"]).status === 0) {
    const source = fileURLToPath(new URL("../custom-test/standalone-shared-library/src/header.c", import.meta.url));
    const check = spawnSync("clang", ["-std=c11", "-fsyntax-only", "-I", dirname(headerPath), source], { encoding: "utf8" });
    assert.ifError(check.error);
    assert.equal(check.status, 0, check.stderr);
  }
  const invalid = write("invalid/package.json", JSON.stringify({
    jayess: { projectKind: "shared-library", exportParameters: { guarded: ["integer?"], missing: [] } },
  }));
  const rejected = join(work, "rejected");
  assert.match(runStandalone(compiler, [libraryEntry, rejected, "", invalid], 1), /Unknown shared-library export 'missing'/u);
  assert.equal(existsSync(rejected), false);
});
