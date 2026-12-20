import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone YAML and XML share JSON trees and declare only required crates", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  for (const name of ["yaml", "xml"]) {
    const source = join(work, `${name}-rust`);
    const entry = fileURLToPath(new URL(`../custom-test/${name}/src/main.js`, import.meta.url));
    const program = buildStandaloneProbe(compiler, entry, source, join(work, `${name}-native`));
    const manifest = readFileSync(join(source, "Cargo.toml"), "utf8");
    if (name === "xml") { assert.match(manifest, /roxmltree = \{ package = "roxmltree", version = "=0\.21\.1"/u); }
    else { assert.doesNotMatch(manifest, /\[dependencies\]/u); }
    assert.equal(runStandalone(program, [], 42), "42");
  }

  const format = write("format.js", `
    import { isMarkup, stringify } from "jayess:xml";
    import { print } from "jayess:console";
    function main() {
      const node = { name: "note", children: [{ text: "A&B" }] };
      if (isMarkup(node) || stringify(node) !== "<note>A&amp;B</note>") { return 1; }
      print(42);
      return 42;
    }`);
  const source = join(work, "format-rust");
  const program = buildStandaloneProbe(compiler, format, source, join(work, "format-native"));
  assert.doesNotMatch(readFileSync(join(source, "Cargo.toml"), "utf8"), /\[dependencies\]/u);
  assert.equal(runStandalone(program, [], 42), "42");

  const emptyPath = join(work, "empty-path");
  mkdirSync(emptyPath);
  const pathKey = Object.keys(process.env).find((key) => key.toUpperCase() === "PATH") ?? "PATH";
  const env = { ...process.env, [pathKey]: emptyPath };
  const embedded = `
    import { parse } from "jayess:yaml";
    import { stringify } from "jayess:xml";
    import { isRegex } from "jayess:regex";
    function main() {
      parse("name: sample");
      stringify({ name: "note" });
      return isRegex("sample");
    }`;
  const rust = runStandalone(compiler, ["--transpile-source", embedded], 0, env);
  assert.match(rust, /pub fn yaml_parse/u);
  assert.match(rust, /pub fn xml_stringify/u);
  assert.doesNotMatch(rust, /roxmltree|jayess_regex::|pub fn net_bind/u);

  const parsing = 'import { parse } from "jayess:xml"; function main() { parse("<note/>"); }';
  assert.match(runStandalone(compiler, ["--transpile-source", parsing], 1, env), /requires transpileFile\(\)/u);
});
