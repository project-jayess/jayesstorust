import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { withTlsServer } from "../custom-test/https-client/with-server.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("native HTTPS verifies the certificate chain and hostname", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/https-client/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.match(readFileSync(generated.manifestPath, "utf8"), /jayess_ureq.*native-tls/u);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  await withTlsServer((args) => {
    const run = spawnSync(compiled.executablePath, args, { encoding: "utf8", timeout: 12000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
});
