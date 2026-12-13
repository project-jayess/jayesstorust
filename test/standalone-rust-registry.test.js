import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { runStandalone } from "./helpers/standalone.js";

test("standalone registry discovery pins cached exact and locked Cargo sources", { skip: !cargoAvailable }, async (t) => {
  const { entry, output, write } = fixture(t, 'import { answer } from "rust:numbers"; function main() { return answer(); }');
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  write("cache/registry/src/index.crates.io-test/numbers-1.2.3/Cargo.toml", '[package]\nname = "numbers"\nversion = "1.2.3"');
  write("cache/registry/src/index.crates.io-test/numbers-1.2.3/src/lib.rs", "pub fn answer() -> i16 { 42 }");
  write("Cargo.lock", `version = 4
[[package]]
name = "numbers"
version = "1.2.3"
source = "registry+https://github.com/rust-lang/crates.io-index"
[[package]]
name = "numbers"
version = "2.0.0"
source = "registry+https://github.com/rust-lang/crates.io-index"
`);
  const empty = join(work, "empty-path");
  mkdirSync(empty);
  const pathKey = Object.keys(process.env).find((key) => key.toUpperCase() === "PATH") ?? "PATH";
  const env = { ...process.env, [pathKey]: empty, CARGO_HOME: join(work, "cache") };
  for (const [index, requirement] of ["=1.2.3", "1", "=9.0.0"].entries()) {
    const manifest = write("Cargo.toml", `[dependencies]\nnumbers = "${requirement}"\n`);
    const destination = join(work, `source-${index}`);
    if (requirement === "=9.0.0") {
      assert.match(runStandalone(compiler, [entry, destination, "", "", manifest], 1, env), /not cached/u);
      assert.equal(existsSync(destination), false);
    } else {
      runStandalone(compiler, [entry, destination, "", "", manifest], 0, env);
      assert.match(readFileSync(join(destination, "Cargo.toml"), "utf8"), /version = "=1\.2\.3"/u);
      assert.equal(existsSync(join(destination, "target")), false);
    }
  }
});
