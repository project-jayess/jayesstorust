import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { options } from "../custom-test/shared-library-buffers/options.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const probe = new URL("../custom-test/shared-library-buffers/src/", import.meta.url);

test("emits buffer layouts and builds a library that a native host can call", async (t) => {
  const { entry, output } = fixture(t, readFileSync(new URL("library.js", probe), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly, options);
  const header = readFileSync(generated.headerPath, "utf8");
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.match(header, /#include <stddef.h>/);
  assert.match(header, /const uint8_t \*\s*data;\s*size_t length;/);
  assert.match(header, /void jayess_free_buffer\(struct JayessOwnedBuffer arg_0\);/);
  assert.match(header, /const double \*\s*data;\s*size_t length;/);
  assert.match(header, /void jayess_free_number_sequence\(struct JayessOwnedNumberSequence arg_0\);/);
  assert.match(header, /void jayess_free_boolean_sequence\(struct JayessOwnedBooleanSequence arg_0\);/);
  assert.match(header, /const struct JayessBufferView \*\s*data;\s*size_t length;/);
  assert.match(header, /void jayess_free_string_sequence\(struct JayessOwnedStringSequence arg_0\);/);
  assert.match(header, /void jayess_free_bytes_sequence\(struct JayessOwnedBytesSequence arg_0\);/);
  assert.match(header, /const struct JayessOptionalNumber \*\s*data;/);
  assert.match(header, /void jayess_free_nullable_string_sequence\(struct JayessOwnedNullableStringSequence arg_0\);/);
  assert.match(header, /struct JayessOwnedNullableNumberSequenceSequence denseRows\(/);
  assert.match(header, /struct JayessOwnedNumberSequenceOrNullSequence sparseRows\(/);
  assert.match(header, /void jayess_free_nullable_bytes_sequence_or_null_sequence\(/);
  assert.match(header, /void jayess_free_return_relay\(struct JayessReturn_relay arg_0\);/);
  assert.match(header, /void jayess_free_return_records\(struct JayessReturn_records arg_0\);/);
  assert.match(header, /struct JayessOwnedNumberSequence grow\(struct JayessNumberSequenceView arg_0, double arg_1\);/);
  assert.match(header, /void jayess_free_return_dictionary\(struct JayessReturn_dictionary arg_0\);/);

  await t.test("native ownership and optional values", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output, options);
    assert.equal(readFileSync(built.entryPath, "utf8"), readFileSync(generated.entryPath, "utf8"));
    assert.equal(readFileSync(built.headerPath, "utf8"), header);
    const host = join(dirname(output), process.platform === "win32" ? "host.exe" : "host");
    const hostSource = fileURLToPath(new URL("host.rs", probe));
    execFileSync("rustc", ["--edition", "2021", hostSource, "-o", host]);
    assert.equal(execFileSync(host, [built.libraryPath], { encoding: "utf8", timeout: 10000 }).trim(), "42");
  });
});

test("rejects a library export that collides with buffer deallocation", (t) => {
  const { entry, output } = fixture(t, 'export function jayess_free_buffer() { return "text"; }');
  assert.throws(() => transpileFile(entry, output, { projectKind: "shared-library" }), /reserved when returning native buffers/);
  assert.equal(existsSync(output), false);
});

test("rejects shared-library sequences with unsupported element descriptors", (t) => {
  const { entry, output } = fixture(t, "export function relay(value) { return value; }");
  assert.throws(() => transpileFile(entry, output, {
    projectKind: "shared-library", exportParameters: { relay: [{ $sequence: "unknown" }] },
  }), /requires 1 parameter types/);
  assert.equal(existsSync(output), false);
});
