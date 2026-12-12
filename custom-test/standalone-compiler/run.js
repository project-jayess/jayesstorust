import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { compileFile } from "jayesstorust";
import { stageLibrary } from "./stage-library.js";

const temporary = fileURLToPath(new URL("../../temp/", import.meta.url));
const example = fileURLToPath(new URL("./src/example.js", import.meta.url));
mkdirSync(temporary, { recursive: true });
const work = mkdtempSync(join(temporary, "compiler-library-"));
const entry = join(work, "compiler-app.js");
copyFileSync(new URL("./src/compiler-app.js", import.meta.url), entry);
stageLibrary(work);

function run(executable, args = []) {
  const result = spawnSync(executable, args, { encoding: "utf8", timeout: 120000 });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}

const consumer = await compileFile(entry, join(work, "consumer"));
const [rust, program] = run(consumer.executablePath, [example, join(work, "example-rust"),
  join(work, "example-program")]).split(/\r?\n/u);
assert.equal(run(program), "42");
console.log(`The library generated Rust at ${rust}`);
console.log(`The sample printed 42. Sample executable at ${program}`);
console.log(`Consumer app at ${consumer.executablePath}`);
