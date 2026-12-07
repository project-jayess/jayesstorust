import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { stageRegistryProbe } from "../custom-test/registry-source/stage.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const script = `
  import assert from "node:assert/strict";
  import { spawnSync } from "node:child_process";
  import { compileFile, transpileFile } from "jayesstorust";
  const [entry, source, output] = process.argv.slice(1);
  assert.throws(() => transpileFile(entry, source), /Rust source.*unavailable|needs an exact version or unambiguous Cargo.lock/u);
  const project = await compileFile(entry, output);
  const run = spawnSync(project.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  console.log(run.stdout.trim());
`;

test("compiles an installed package whose registry source Cargo must resolve", { skip: !cargoAvailable }, (t) => {
  const { output } = fixture(t, "");
  const { entry, cargoHome, installed } = stageRegistryProbe(dirname(output));
  const vendor = join(dirname(output), "vendor");
  const newer = join(vendor, "jayess-registry-probe-math-1.1.0");
  cpSync(join(vendor, "jayess-registry-probe-math-1.0.0"), newer, { recursive: true });
  const manifest = join(newer, "Cargo.toml");
  writeFileSync(manifest, readFileSync(manifest, "utf8").replace("1.0.0", "1.1.0"));
  const source = join(dirname(output), "source-only");
  const run = spawnSync(process.execPath, ["--input-type=module", "-e", script, entry, source, output], {
    env: { ...process.env, CARGO_HOME: cargoHome }, encoding: "utf8",
  });
  assert.ifError(run.error);
  assert.equal(run.status, 0, run.stderr);
  assert.equal(run.stdout.trim(), "42");
  assert.match(readFileSync(join(output, "Cargo.toml"), "utf8"), /version = "=1\.1\.0"/u);
  assert.equal(existsSync(source), false);
  assert.equal(existsSync(join(installed, "Cargo.lock")), false);
  assert.equal(readdirSync(output).some((name) => name.startsWith(".cargo-source-")), false);
});

test("reports how to install Rust when registry source resolution needs Cargo", (t) => {
  const { output } = fixture(t, "");
  const { entry, cargoHome, installed } = stageRegistryProbe(dirname(output));
  const manifest = join(installed, "Cargo.toml");
  writeFileSync(manifest, readFileSync(manifest, "utf8").replace("^1", "=1.0.0"));
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => name.toLowerCase() !== "path"));
  env.PATH = dirname(output);
  env.CARGO_HOME = cargoHome;
  const source = join(dirname(output), "source-only");
  const run = spawnSync(process.execPath, ["--input-type=module", "-e", script, entry, source, output], { env, encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 1, run.stderr);
  assert.match(run.stderr, /Native compilation needs Rust/u);
  assert.equal(existsSync(source), false);
  assert.deepEqual(readdirSync(output), []);
});
