import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("HTTP request body options require a numeric maxBytes field", () => {
  assert.throws(() => transpile(`
    import { bodyText, createServer } from "jayess:http";
    function main() {
      createServer((request, reply) => { bodyText(request, { maxBytes: "5" }); });
      return 0;
    }
  `), /requires a number 'maxBytes' field/u);
});

test("HTTPS server options require a complete PEM pair", () => {
  assert.throws(() => transpile(`
    import { createServer } from "jayess:http";
    function main() { createServer((request, response) => {}, { tls: { certificate: "pem" } }); return 0; }
  `), /requires string certificate and privateKey fields/u);
});

test("HTTP composition rejects non-handler elements", () => {
  assert.throws(() => transpile('import { compose } from "jayess:http"; function main() { compose([42]); return 0; }'),
    /requires handlers accepting an HTTP request and response/u);
});

test("HTTP stream producers must return tasks with the matching chunk type", () => {
  assert.throws(() => transpile(`
    import { createServer, sendTextStream } from "jayess:http";
    function main() {
      createServer((request, reply) => { sendTextStream(reply, () => "text"); });
      return 0;
    }
  `), /zero-argument callable returning a task of string or null/u);
});

for (const feature of ["http-server", "http-send", "https-server", "http-routing", "http-streaming", "http-static",
  "http-subprocess-stream", "http-async-producer"]) {
  test(`native ${feature} serves a loopback request`, { skip: !cargoAvailable }, async (t) => {
    const source = readFileSync(new URL(`../custom-test/${feature}/src/main.js`, import.meta.url), "utf8");
    const { entry, output } = fixture(t, source);
    const sourceOnly = join(dirname(output), "source-only");
    const generated = transpileFile(entry, sourceOnly);
    assert.equal(existsSync(join(sourceOnly, "target")), false);
    assert.match(readFileSync(generated.manifestPath, "utf8"), /jayess_tiny_http.*tiny_http/u);
    if (feature === "https-server") assert.match(readFileSync(generated.manifestPath, "utf8"), /ssl-rustls/u);
    const compiled = await compileFile(entry, output);
    assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
    const args = feature === "https-server" ? ["server", "server-key", "ca"].map((file) =>
      fileURLToPath(new URL(`../custom-test/https-client/fixtures/${file}.pem`, import.meta.url))) : [];
    const run = spawnSync(compiled.executablePath, args, { cwd: dirname(output), encoding: "utf8", timeout: 12000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
}
