import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone config selects formats, defers reads, and uses JSON root semantics", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  const entry = fileURLToPath(new URL("../custom-test/config/src/main.js", import.meta.url));
  const mixedRust = join(work, "mixed-rust");
  assert.equal(runStandalone(buildStandaloneProbe(compiler, entry, mixedRust, output), [], 42), "42");
  assert.match(readFileSync(join(mixedRust, "Cargo.toml"), "utf8"), /jayess_toml = \{ package = "toml"/u);

  const delayed = JSON.stringify(join(work, "delayed.json"));
  const nonObject = JSON.stringify(write("array.json", "[]"));
  const malformed = JSON.stringify(write("malformed.json", "{"));
  const jsonOnly = write("explicit.js", `
    import { loadJson, loadJsonSync, get } from "jayess:config";
    import { kind } from "jayess:json";
    import { writeTextSync } from "jayess:fs";
    import { waitSync } from "jayess:async";
    import { print } from "jayess:console";
    function main() {
      const ready = loadJson(${delayed});
      writeTextSync(${delayed}, '{"present":null}');
      if (kind(get(waitSync(ready), "present", 42)) !== "null") { return 1; }
      try { loadJsonSync(${nonObject}); return 2; } catch (error) {}
      try { loadJsonSync(${malformed}); return 3; } catch (error) {}
      print(42);
      return 42;
    }`);
  const jsonRust = join(work, "json-rust");
  const program = buildStandaloneProbe(compiler, jsonOnly, jsonRust, join(work, "json-native"));
  assert.doesNotMatch(readFileSync(join(jsonRust, "Cargo.toml"), "utf8"), /\[dependencies\]/u);
  assert.equal(runStandalone(program, [], 42), "42");
});
