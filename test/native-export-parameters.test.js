import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { options } from "../custom-test/shared-library-parameters/options.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("specializes native exports with destructuring, defaults, and fixed rest slots", async (t) => {
  const project = new URL("../custom-test/shared-library-parameters/src/", import.meta.url);
  const { entry, output } = fixture(t, readFileSync(new URL("library.js", project), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly, options);
  const header = readFileSync(generated.headerPath, "utf8");
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.match(header, /double scoreDefault\(struct \w+ arg_0, struct \w+ arg_1\);/u);
  assert.match(header, /double scoreWithExtras\(struct \w+ arg_0, struct \w+ arg_1, struct JayessOptionalNumber arg_2, double arg_3, double arg_4\);/u);

  await t.test("native aliases use the exported parameter bindings", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output, options);
    for (const key of ["entryPath", "manifestPath", "headerPath"]) {
      assert.equal(readFileSync(built[key], "utf8"), readFileSync(generated[key], "utf8"));
    }
    const host = join(output, process.platform === "win32" ? "host.exe" : "host");
    execFileSync("rustc", ["--edition", "2021", fileURLToPath(new URL("host.rs", project)), "-o", host]);
    assert.equal(execFileSync(host, [built.libraryPath], { encoding: "utf8", timeout: 10000 }).trim(), "42");
  });
});

test("validates native signature arity before writing output", (t) => {
  const { entry, output, write } = fixture(t, "export function score(base, bonus = base) { return base + bonus; }");
  const projectKind = "shared-library";
  const explicit = (score) => ({ projectKind, exportParameters: { score } });
  assert.throws(() => transpileFile(entry, output, { projectKind }), /requires an explicit exportParameters signature/u);
  for (const types of [[], ["number", "number", "number"]]) {
    assert.throws(() => transpileFile(entry, output, explicit(types)), /requires 1 to 2 parameter types/u);
  }
  const rest = write("rest.js", "export function score(base = 0, bonus, ...extras) { return base + bonus; }");
  assert.throws(() => transpileFile(rest, output, explicit(["number"])), /requires at least 2 parameter types/u);
  const binding = write("binding.js", "const score = 42; export { score };");
  assert.throws(() => transpileFile(binding, output, explicit([])), /must be a Jayess function/u);
  assert.equal(existsSync(output), false);
});
