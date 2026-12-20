import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { schemaErrors } from "../custom-test/schema-validation/expected-errors.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone regex and validation retain native value identity and select Cargo support", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  for (const [name, status, expected] of [["regex", 42, "42"], ["schema-validation", 0, schemaErrors.join("\n")]]) {
    const source = join(work, `${name}-rust`);
    const entry = fileURLToPath(new URL(`../custom-test/${name}/src/main.js`, import.meta.url));
    const program = buildStandaloneProbe(compiler, entry, source, join(work, `${name}-native`));
    const manifest = readFileSync(join(source, "Cargo.toml"), "utf8");
    if (name === "regex") { assert.match(manifest, /jayess_regex = \{ package = "regex", version = "=1\.12\.2"/u); }
    else { assert.doesNotMatch(manifest, /\[dependencies\]/u); }
    assert.equal(runStandalone(program, [], status).replace(/\r\n/gu, "\n"), expected);
  }

  const entry = write("mixed.js", `
    import { create, isRegex, test } from "jayess:regex";
    import { isSchema, string, assertValid } from "jayess:validate";
    import { parse, stringify } from "jayess:xml";
    import { print } from "jayess:console";
    function main() {
      const pattern = create("^<note");
      const schema = string();
      const handles = { pattern, schema };
      const write = () => assertValid(handles.schema, stringify(parse("<note/>")));
      if (!test(handles.pattern, write()) || handles.pattern !== pattern || handles.schema !== schema) { return 1; }
      if (pattern === create("^<note") || isRegex(schema) || isSchema(pattern)) { return 2; }
      print(42);
      return 42;
    }`);
  const source = join(work, "mixed-rust");
  const program = buildStandaloneProbe(compiler, entry, source, join(work, "mixed-native"));
  const manifest = readFileSync(join(source, "Cargo.toml"), "utf8");
  assert.match(manifest, /package = "regex"/u);
  assert.match(manifest, /package = "roxmltree"/u);
  assert.equal(runStandalone(program, [], 42), "42");
});
