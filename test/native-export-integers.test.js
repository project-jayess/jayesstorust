import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { options } from "../custom-test/shared-library-integers/options.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const probe = new URL("../custom-test/shared-library-integers/src/", import.meta.url);

test("shared-library integers have fixed-width C layouts in both build modes", async (t) => {
  const { entry, output } = fixture(t, readFileSync(new URL("library.js", probe), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly, options);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const header = readFileSync(generated.headerPath, "utf8");
  assert.match(header, /int16_t value;/u);
  assert.match(header, /score\(int16_t arg_0, uint64_t arg_1\);/u);
  assert.match(header, /maybe\(struct JayessOptionalU16 arg_0\);/u);

  await t.test("the native host checks signed results, wide inputs, and optional values", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output, options);
    for (const key of ["entryPath", "manifestPath", "headerPath"]) {
      assert.deepEqual(readFileSync(built[key]), readFileSync(generated[key]));
    }
    const host = join(output, process.platform === "win32" ? "host.exe" : "host");
    execFileSync("rustc", ["--edition", "2021", fileURLToPath(new URL("host.rs", probe)), "-o", host]);
    assert.equal(execFileSync(host, [built.libraryPath], { encoding: "utf8", timeout: 10000 }).trim(), "42");
  });
});

test("integer export diagnostics require status reporting for fallible conversions", (t) => {
  const { entry, output, write } = fixture(t, "export function score(value) { return value; }");
  const basic = { projectKind: "shared-library" };
  assert.throws(() => transpileFile(entry, output, { ...basic, exportParameters: { score: ["u64"] } }),
    /requires catchExportErrors for checked integer conversion/u);
  assert.throws(() => transpileFile(entry, output, { ...basic, exportReturns: { score: "i32" } }),
    /requires catchExportErrors for checked integer conversion/u);
  const bad = write("bad.js", 'export function score() { return "wrong type"; }');
  assert.throws(() => transpileFile(bad, output, { ...basic, catchExportErrors: true, exportReturns: { score: "i16" } }),
    /requires a return type of number for its integer ABI/u);
  assert.equal(existsSync(output), false);
  const narrow = transpileFile(entry, output, { ...basic, exportParameters: { score: ["i32"] } });
  assert.match(readFileSync(narrow.headerPath, "utf8"), /double score\(int32_t arg_0\);/u);
});
