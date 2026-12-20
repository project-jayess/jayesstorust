import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { withTlsServer } from "../custom-test/https-client/with-server.js";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone HTTP clients and servers build and exchange verified loopback responses", { skip: !cargoAvailable }, async (t) => {
  const { output } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  for (const name of ["http-client", "https-client", "http-server", "https-server", "http-scheduled-client", "http-dispatch-local",
    "http-dispatch-timers", "http-send", "http-routing", "http-static", "http-signed-cookies", "http-streaming",
    "http-async-producer", "http-subprocess-stream", "http-stream-backpressure", "http-cooperative-transport"]) {
    await t.test(name, async () => {
      const entry = fileURLToPath(new URL(`../custom-test/${name}/src/main.js`, import.meta.url));
      const source = join(work, `${name}-rust`);
      const program = buildStandaloneProbe(compiler, entry, source, join(work, `${name}-native`));
      const manifest = readFileSync(join(source, "Cargo.toml"), "utf8");
      assert.equal(manifest.includes('package = "ureq"'), !["http-stream-backpressure", "http-cooperative-transport"].includes(name));
      assert.equal(manifest.includes('package = "tiny_http"'), !["http-client", "https-client"].includes(name));
      const args = name === "https-server" ? ["server", "server-key", "ca"].map((file) =>
        fileURLToPath(new URL(`../custom-test/https-client/fixtures/${file}.pem`, import.meta.url))) : [];
      if (name === "https-client") {
        await withTlsServer((args) => assert.equal(runStandalone(program, args, 42, undefined, work), "42"));
      } else {
        assert.equal(runStandalone(program, args, 42, undefined, work), "42");
      }
    });
  }
});
