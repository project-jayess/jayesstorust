import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { compileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("the window library executes a program beside the app", { skip: !cargoAvailable }, async (t) => {
  const suffix = process.platform === "win32" ? ".exe" : "";
  const filename = `link-sample${suffix}`;
  const { entry, output, write } = fixture(t, `
    import { executeLink, openLink } from "jayess:window";
    function main() {
      if (executeLink("Example files") || executeLink("https://example.com/")
          || openLink("missing.txt")) {
        return 1;
      }
      return executeLink("Example files/${filename}") ? 0 : 2;
    }
  `);
  const root = dirname(output);
  const helper = `
    import { writeTextSync } from "jayess:fs";
    function main() { writeTextSync("Launch result.txt", "The Jayess link ran the sample program.\\n"); return 0; }
  `;
  const builtHelper = await compileFile(write("helper.js", helper), join(root, "helper"));
  const built = await compileFile(entry, output);
  const launch = join(root, "launch");
  const files = join(launch, "Example files");
  mkdirSync(files, { recursive: true });
  copyFileSync(builtHelper.executablePath, join(files, filename));
  const app = join(launch, `app${suffix}`);
  copyFileSync(built.executablePath, app);
  const result = spawnSync(app, [], { cwd: root, encoding: "utf8", timeout: 10000, windowsHide: true });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  const marker = join(files, "Launch result.txt");
  const expected = "The Jayess link ran the sample program.\n";
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    if (existsSync(marker) && readFileSync(marker, "utf8") === expected) return;
    await delay(25);
  }
  assert.fail("The sample program did not write its result next to its executable");
});
