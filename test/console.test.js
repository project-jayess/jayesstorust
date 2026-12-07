import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("resolves console in string mode and diagnoses unsupported calls", () => {
  const source = 'import { print } from "jayess:console"; function main() { print(42); return 0; }';
  assert.match(transpile(source), /println!\("\{\}", 4\.2e\+1_f64\)/u);
  assert.throws(() => transpile(source.replace("print(42)", "print([])")), /require scalar values/u);
  assert.throws(() => transpile(source.replace("print(42)", "print(1, 2)")), /expects 1 arguments/u);
  assert.throws(() => transpile(source.replace("jayess:console", "jayess:missing")), /Unknown Jayess standard module/u);
});

test("prints stdout and stderr and reads UTF-8 input through the generated binary", { skip: !cargoAvailable }, async (t) => {
  const source = `
    import * as console from "jayess:console";
    function main() {
      const first = console.prompt("> ");
      console.print(first ?? "EOF");
      const second = console.readLine();
      console.log(second ?? "EOF");
      console.writeLine(console.readStdin());
      console.error(second);
      return 42;
    }
  `;
  const { entry, output } = fixture(t, source);
  const generated = transpileFile(entry, join(output, "source"));
  assert.equal(readFileSync(generated.entryPath, "utf8"), transpile(source));
  assert.equal(existsSync(join(output, "source", "target")), false);
  const { executablePath } = await compileFile(entry, join(output, "native"));
  const run = spawnSync(executablePath, [], { input: "Kia ora 🚀\r\n\r\nremainder", encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.stdout.replaceAll("\r\n", "\n"), "> Kia ora 🚀\n\nremainder\n");
  assert.equal(run.stderr.replaceAll("\r\n", "\n"), "\n");
  assert.equal(run.status, 42);
  const eof = spawnSync(executablePath, [], { input: "", encoding: "utf8" });
  assert.ifError(eof.error);
  assert.equal(eof.stdout.replaceAll("\r\n", "\n"), "> EOF\nEOF\n\n");
  assert.equal(eof.stderr.replaceAll("\r\n", "\n"), "null\n");
  assert.equal(eof.status, 42);
});
