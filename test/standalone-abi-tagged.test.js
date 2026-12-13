import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildAbiProbe } from "../custom-test/standalone-compiler/abi-probe.js";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { runStandalone } from "./helpers/standalone.js";

test("standalone dictionary and union ABI layouts copy and release selected values", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  const clang = spawnSync("clang", ["--version"]).status === 0;
  for (const [folder, name, declaration] of [
    ["standalone-abi-dictionaries", "dictionary", /const struct JayessArgument_6_update_0_value_item \* data;/u],
    ["standalone-abi-unions", "union", /JayessReturn_choice_Tag_String = 2,/u],
  ]) {
    const project = new URL(`../custom-test/${folder}/`, import.meta.url);
    const { header } = buildAbiProbe(compiler, work, project, name);
    assert.match(readFileSync(header, "utf8"), declaration);
    if (clang) {
      const source = fileURLToPath(new URL("src/header.c", project));
      const check = spawnSync("clang", ["-std=c11", "-fsyntax-only", "-I", dirname(header), source], { encoding: "utf8" });
      assert.ifError(check.error);
      assert.equal(check.status, 0, check.stderr);
    }
  }

  const library = write("invalid/library.js", "export function choice(value) { return value; }");
  const manifest = write("invalid/package.json", JSON.stringify({
    jayess: { projectKind: "shared-library", exportParameters: { choice: [{ "$union": ["number", "number"] }] } },
  }));
  const rejected = join(work, "invalid-union");
  assert.match(runStandalone(compiler, [library, rejected, "", manifest], 1), /Duplicate native union variant/u);
  assert.equal(existsSync(rejected), false);
});
