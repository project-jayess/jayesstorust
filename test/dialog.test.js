import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { parse } from "smol-toml";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("dialog option types are checked before code generation", () => {
  assert.throws(() => transpile(`
    import { openFile } from "jayess:dialog";
    function main() { openFile({ multiple: "yes" }); return 0; }
  `), /Invalid option 'multiple'/u);
});

test("transpile-only emits the portal feature for Linux and the native adapter for Windows and macOS", (t) => {
  const { entry, output } = fixture(t, `
    import { openDirectory } from "jayess:dialog";
    import { waitSync } from "jayess:async";
    function main() { waitSync(openDirectory({ title: "Directory" })); return 0; }
  `);
  const generated = transpileFile(entry, output);
  const { target } = parse(readFileSync(generated.manifestPath, "utf8"));
  assert.deepEqual(target['cfg(target_os = "linux")'].dependencies.jayess_rfd.features, ["xdg-portal"]);
  assert.equal(target['cfg(any(target_os = "windows", target_os = "macos"))'].dependencies.jayess_rfd.features, undefined);
  assert.equal(existsSync(join(output, "target")), false);
});

test("native dialog adapter validates requests without opening a desktop window", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/dialog/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const manifest = readFileSync(generated.manifestPath, "utf8");
  assert.match(manifest, /\[target\..*\.dependencies\][\s\S]*jayess_rfd.*0\.18\.0/u);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
