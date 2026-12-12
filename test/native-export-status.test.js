import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { options } from "../custom-test/shared-library-status/options.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const project = new URL("../custom-test/shared-library-status/src/", import.meta.url);
const source = readFileSync(new URL("library.js", project), "utf8");

test("emits reusable native status layouts without invoking Cargo", async (t) => {
  const { entry, output, write } = fixture(t, source);
  const root = dirname(output);
  const sourceOnly = join(root, "source-only");
  const packageJson = write("settings/package.json", JSON.stringify({ version: "2.3.4", jayess: options }));
  const generated = transpileFile(entry, sourceOnly, { packageJson });
  const header = readFileSync(generated.headerPath, "utf8");
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.match(header, /struct JayessStatus_guarded \{\s*uint8_t ok;\s*struct JayessReturn_guarded value;/);
  assert.match(header, /struct JayessStatus_notify \{\s*uint8_t ok;\s*struct JayessOwnedBuffer error;/);
  assert.match(header, /void jayess_free_status_guarded\(struct JayessStatus_guarded arg_0\);/);
  assert.match(header, /enum JayessReturn_choice_Tags \{\s*JayessReturn_choice_Tag_Null = 0,/);
  const clangAvailable = spawnSync("clang", ["--version"]).status === 0;
  await t.test("C callers can use generated tag constants", { skip: !clangAvailable }, () => {
    const host = fileURLToPath(new URL("tags.c", project));
    execFileSync("clang", ["-std=c11", "-fsyntax-only", "-I", dirname(generated.headerPath), host]);
  });

  await t.test("native caller recovers from export and initializer failures", { skip: !cargoAvailable }, async () => {
    const host = join(root, process.platform === "win32" ? "host.exe" : "host");
    execFileSync("rustc", ["--edition", "2021", fileURLToPath(new URL("host.rs", project)), "-o", host]);
    const built = await compileFile(entry, output, { packageJson });
    assert.match(basename(built.libraryPath), /jayess_program-2\.3\.4\.(?:dll|so|dylib)$/u);
    assert.equal(readFileSync(built.headerPath, "utf8"), header);
    assert.equal(readFileSync(built.entryPath, "utf8"), readFileSync(generated.entryPath, "utf8"));
    assert.equal(execFileSync(host, [built.libraryPath], { encoding: "utf8", timeout: 10000 }).trim(), "42");
    const bad = write("failed-init.js", source.replace("const base = 40;", `
      function load(value) {
        if (value === 0) { throw "startup failed"; }
        return value;
      }
      const base = load(0);
    `));
    const failed = await compileFile(bad, join(root, "failed-library"), options);
    assert.equal(execFileSync(host, [failed.libraryPath, "--init-failure"], {
      encoding: "utf8", timeout: 10000,
    }).trim(), "42");
    const awaited = write("awaited-init.js", `
      import { rejected } from "jayess:async";
      await rejected("startup failed");
      ${source}
    `);
    const failedAwait = await compileFile(awaited, join(root, "failed-async-library"), options);
    assert.equal(execFileSync(host, [failedAwait.libraryPath, "--init-failure"], {
      encoding: "utf8", timeout: 10000,
    }).trim(), "42");
  });
});

test("native tag identifiers cannot collide with function names", (t) => {
  const { entry, output } = fixture(t, `
    export function choice(value) { return value; }
    export function JayessReturn_choice_Tag_Boolean() { return 42; }
  `);
  assert.throws(() => transpileFile(entry, output, {
    projectKind: "shared-library", exportParameters: { choice: [{ $union: ["boolean", "string"] }] },
  }), /reserved for a native union tag/u);
  assert.equal(existsSync(output), false);
});
