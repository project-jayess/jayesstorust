import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("signed cookies share the HTTP and cookie argument checks", () => {
  const source = (call) => `
    import { createServer, setSignedCookie, verifySession } from "jayess:http";
    function main() { ${call}; return 0; }
  `;
  assert.throws(() => transpile(source('verifySession(42, "key")')), /require string or null/u);
  assert.throws(() => transpile(source('createServer((req, reply) => { setSignedCookie(reply, "id", "42", "key", { secure: "yes" }); })')),
    /Cookie option 'secure' values require boolean/u);
});

test("source-only session signing includes just its reachable dependency", (t) => {
  const { entry, output } = fixture(t, `
    import { signSession } from "jayess:http";
    function main() { signSession("42", "key"); return 0; }
  `);
  const result = transpileFile(entry, output);
  const manifest = readFileSync(result.manifestPath, "utf8");
  assert.match(manifest, /jayess_ring.*ring/u);
  assert.doesNotMatch(manifest, /ureq|tiny_http/u);
  assert.equal(existsSync(join(output, "target")), false);
});

test("native session verification and HTTP cookies round trip in both compiler modes", async (t) => {
  const probe = new URL("../custom-test/http-signed-cookies/src/", import.meta.url);
  const read = (file) => readFileSync(new URL(file, probe), "utf8");
  const { entry, output, write } = fixture(t, read("main.js"));
  for (const file of ["round-trip.js", "session.js"]) write(file, read(file));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("signed header and HMAC vector", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output);
    const sources = ({ entryPath }) => {
      const src = dirname(entryPath);
      return readdirSync(src).sort().map((file) => [file, readFileSync(join(src, file), "utf8")]);
    };
    assert.deepEqual(sources(built), sources(generated));
    assert.deepEqual(readFileSync(built.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 12000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
});
