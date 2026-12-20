import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { stageCertificateFixtures } from "../custom-test/standalone-compiler/stage-certificate-fixtures.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone certificate projects select parsing and fingerprint dependencies", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  stageCertificateFixtures(work);
  const { executablePath: compiler } = await buildConsumer(work);
  for (const [name, ring, parser] of [
    ["crypto-pem", true, false], ["crypto-trust-anchors", true, false],
    ["crypto-x509", false, true], ["crypto-x509-chain", true, true],
  ]) {
    const entry = fileURLToPath(new URL(`../custom-test/${name}/src/main.js`, import.meta.url));
    const source = join(work, `${name}-rust`);
    const program = buildStandaloneProbe(compiler, entry, source, join(work, `${name}-native`));
    const manifest = readFileSync(join(source, "Cargo.toml"), "utf8");
    assert.equal(manifest.includes('package = "ring"'), ring, name);
    assert.equal(manifest.includes('package = "x509-parser"'), parser, name);
    assert.equal(manifest.includes('package = "chrono"'), parser, name);
    assert.equal(runStandalone(program, [], 42, undefined, work), "42");
  }

  const pem = write("parse-pem.js", `
    import { certificateFromPem } from "jayess:crypto";
    function main() {
      const value = certificateFromPem("-----BEGIN CERTIFICATE-----\\nMAA=\\n-----END CERTIFICATE-----");
      return value.label === "CERTIFICATE" ? 42 : 1;
    }`);
  const source = join(work, "pem-rust");
  const program = buildStandaloneProbe(compiler, pem, source, join(work, "pem-native"));
  assert.equal(runStandalone(program, [], 42), "");
  assert.doesNotMatch(readFileSync(join(source, "Cargo.toml"), "utf8"), /\[dependencies\]/u);
});
