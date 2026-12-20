import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "./build-consumer.js";
import { stagePackedLibrary } from "./pack-library.js";
import { stageExportProbe } from "./stage-export-probe.js";
import { buildLibraryProbe } from "../standalone-shared-library/probe.js";
import { buildAggregateProbe } from "../standalone-abi-aggregates/probe.js";
import { buildAbiProbe } from "./abi-probe.js";
import { schemaErrors } from "../schema-validation/expected-errors.js";
import { buildUtilityProbes } from "./build-utility-probes.js";

const temporary = fileURLToPath(new URL("../../temp/", import.meta.url));
const example = fileURLToPath(new URL("./src/example.js", import.meta.url));
mkdirSync(temporary, { recursive: true });
const work = mkdtempSync(join(temporary, "compiler-library-"));

function run(executable, args = [], status = 0, env) {
  const result = spawnSync(executable, args, { encoding: "utf8", timeout: 120000, env });
  assert.ifError(result.error);
  assert.equal(result.status, status, result.stderr);
  return result.stdout.trim().replace(/\r\n/gu, "\n");
}

const consumer = await buildConsumer(work, process.argv.includes("--packed") ? stagePackedLibrary : undefined);
const [rust, program] = run(consumer.executablePath, [example, join(work, "example-rust"),
  join(work, "example-program")]).split(/\r?\n/u);
assert.equal(run(program), "42");
const [, exportsProgram] = run(consumer.executablePath, [stageExportProbe(work),
  join(work, "exports-rust"), join(work, "exports-build")]).split(/\r?\n/u);
assert.equal(run(exportsProgram, [], 42), "42");
console.log(`The library generated Rust at ${rust}`);
console.log(`The sample printed 42. Sample executable at ${program}`);
console.log(`Consumer app at ${consumer.executablePath}`);
console.log(`Package exports sample executable at ${exportsProgram}`);

if (process.argv.includes("--self-host")) {
  const compiler = join(work, "compiler-app.js");
  const [, second] = run(consumer.executablePath, [compiler, join(work, "self-rust"),
    join(work, "self-native")]).split(/\r?\n/u);
  for (const [name, expected, entry = "main.js", exitStatus = 42] of [
    ["standalone-rust-crate", "42"], ["standalone-rust-scalars", "42"], ["standalone-exceptions", "42"],
    ["standalone-jsx", "42"],
    ["standalone-closures", "42"], ["standalone-cargo", "42"], ["template-literals", "answer: 42"],
    ["string", "42"], ["path-resolution", join("..", "tests", "probe.js")], ["standalone-switch", "42"],
    ["standalone-rust-discovery", "42"],
    ["standalone-rust-collections", "42"],
    ["standalone-parameters", "42"],
    ["standalone-async", "42"],
    ["standalone-async-batch", "42"],
    ["standalone-task-selection", "42"],
    ["standalone-classes", "42"],
    ["standalone-class-keys", "42"],
    ["standalone-class-layout", "42"],
    ["standalone-shape-flow", "42"],
    ["standalone-call-shapes", "42"],
    ["standalone-caller-shapes", "42"], ["standalone-field-flow", "42"],
    ["standalone-generators", "42"],
    ["standalone-async-generators", "42"],
    ["standalone-generator-storage", "42"],
    ["standalone-generator-control", "42"],
    ["standalone-generator-shapes", "42"],
    ["standalone-owner-graph", "42"],
    ["standalone-call-lifetime", "42"],
    ["standalone-suspension-ownership", "42"],
    ["standalone-task-shapes", "42"],
    ["iter", "42"], ["iter-callbacks", "42"],
    ["rust-iterator-handles", "42", "ranges.js"],
    ["standalone-rust-pointers", "42"],
    ["standalone-rust-views", "42"],
    ["standalone-rust-unsized", "42"],
    ["standalone-rust-bytes", "42"],
    ["standalone-rust-byte-rows", "42"],
    ["buffer", "42"], ["bytes-operations", "42"], ["encoding", "42"], ["standalone-file-data", "42"],
    ["standalone-filesystem", "42"], ["standalone-filesystem-temp", "42"],
    ["process-metadata", "42"], ["system", "42"], ["querystring", "42"], ["url", "42"],
    ["dotenv", "42"], ["ini", "42"], ["config", "42"],
    ["csv", "42"], ["glob", "42"], ["form", "42"], ["assertions", "42"], ["test-runner", "42"],
    ["yaml", "42"], ["xml", "42"], ["regex", "42"], ["schema-validation", schemaErrors.join("\n"), "main.js", 0],
    ["mime", "42"], ["cookie", "42"], ["cli", "42"], ["time", "42"], ["tcp", "42"],
    ["standalone-workers", "42"],
    ["standalone-worker-queues", "42"],
  ]) {
    const sample = fileURLToPath(new URL(`../${name}/src/${entry}`, import.meta.url));
    const [, linked] = run(second, [sample, join(work, `${name}-rust`),
      join(work, `${name}-native`)]).split(/\r?\n/u);
    const env = name === "standalone-filesystem-temp" ? { ...process.env, TMP: work, TEMP: work, TMPDIR: work } : undefined;
    assert.equal(run(linked, [], exitStatus, env), expected);
    console.log(`Second-generation probe ${name} passed.`);
  }
  buildUtilityProbes(second, work);
  buildLibraryProbe(second, work);
  console.log("Second-generation shared library probe passed.");
  buildAggregateProbe(second, work);
  console.log("Second-generation aggregate ABI probe passed.");
  buildAbiProbe(second, work, new URL("../standalone-abi-sequences/", import.meta.url), "sequence");
  console.log("Second-generation sequence ABI probe passed.");
  buildAbiProbe(second, work, new URL("../standalone-abi-dictionaries/", import.meta.url), "dictionary");
  buildAbiProbe(second, work, new URL("../standalone-abi-unions/", import.meta.url), "union");
  console.log("Second-generation dictionary and union ABI probes passed.");
  console.log(`Second-generation compiler at ${second}`);
}
