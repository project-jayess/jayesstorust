import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpileFile } from "jayesstorust";
import { options } from "../custom-test/shared-library-unit/options.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("shared libraries represent null and empty shapes in portable C layouts", async (t) => {
  const probe = new URL("../custom-test/shared-library-unit/src/", import.meta.url);
  const { entry, output } = fixture(t, readFileSync(new URL("library.js", probe), "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly, options);
  const header = readFileSync(generated.headerPath, "utf8");
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.match(header, /void notify\(uint8_t arg_0\);/u);
  assert.match(header, /struct JayessNested_5_relay_value \{\s*uint8_t item_0;/u);
  assert.match(header, /struct JayessNested_11_emptyShapes_0 \{\s*uint8_t reserved;/u);
  assert.match(header, /struct JayessNullSequenceView \{\s*const uint8_t \* data;/u);
  assert.match(header, /void jayess_free_null_sequence\(struct JayessOwnedNullSequence arg_0\);/u);

  const clangAvailable = spawnSync("clang", ["--version"]).status === 0;
  await t.test("the generated declarations compile as C11", { skip: !clangAvailable }, () => {
    const source = fileURLToPath(new URL("header.c", probe));
    execFileSync("clang", ["-std=c11", "-fsyntax-only", "-I", dirname(generated.headerPath), source]);
  });

  await t.test("native host preserves presence, shape and sequence length", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output, options);
    assert.deepEqual(readFileSync(built.entryPath), readFileSync(generated.entryPath));
    assert.equal(readFileSync(built.headerPath, "utf8"), header);
    const host = join(dirname(output), process.platform === "win32" ? "host.exe" : "host");
    execFileSync("rustc", ["--edition", "2021", fileURLToPath(new URL("host.rs", probe)), "-o", host]);
    assert.equal(execFileSync(host, [built.libraryPath], { encoding: "utf8", timeout: 10000 }).trim(), "42");
  });
});
