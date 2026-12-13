import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildAbiProbe } from "../custom-test/standalone-compiler/abi-probe.js";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("standalone C sequence exports own copied rows and release nested resources", { skip: !cargoAvailable }, async (t) => {
  const { output } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  const project = new URL("../custom-test/standalone-abi-sequences/", import.meta.url);
  const { header, plainHeader } = buildAbiProbe(compiler, work, project, "sequence");
  assert.match(readFileSync(header, "utf8"), /const struct JayessArgument_9_copy_rows_0_item \* data;/u);
  assert.match(readFileSync(plainHeader, "utf8"), /void jayess_free_return_append\(struct JayessReturn_append arg_0\);/u);
  if (spawnSync("clang", ["--version"]).status === 0) {
    const source = fileURLToPath(new URL("./src/header.c", project));
    const check = spawnSync("clang", ["-std=c11", "-fsyntax-only", "-I", dirname(header), source], { encoding: "utf8" });
    assert.ifError(check.error);
    assert.equal(check.status, 0, check.stderr);
  }
});
