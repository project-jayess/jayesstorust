import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("maps diagnose malformed bulk entries during transpilation", () => {
  assert.throws(() => transpile(`
    import { fromEntries } from "jayess:collections/map";
    function main() { fromEntries([[1]]); return 0; }
  `), /two-item pairs/u);
});

test("dictionary type guards require a mutable example", () => {
  assert.throws(() => transpile(`
    import { isDictionary } from "jayess:object";
    function main() { isDictionary(null, { score: 0 }); return 0; }
  `), /requires a mutable object example/u);
});

test("sequence type guards require an immutable sequence example", () => {
  assert.throws(() => transpile(`
    import { isSequence } from "jayess:array";
    function main() { isSequence(null, [42]); return 0; }
  `), /requires an immutable sequence example/u);
});

for (const [probe, description] of [
  ["collections-map", "preserve insertion order through replacement and bulk updates"],
  ["collections-map-identity", "compare byte-buffer keys by identity and share stored values"],
  ["collections-json-identity", "preserve parsed JSON identities across map and set operations"],
  ["collections-native-identity", "preserve watcher and cancellation token identities across maps and sets"],
  ["collections-file-streams", "preserve file stream identity, direction, and cursor state across maps and sets"],
  ["collections-tcp", "preserve socket and polling listener identity across maps and sets"],
  ["collections-subprocess", "preserve subprocess handles and reader cursors across maps and sets"],
  ["collections-timer-token", "preserve timer token identity across maps and sets"],
  ["collections-markup", "preserve markup as a distinct value across collections and generator completion"],
  ["collections-schema", "preserve validation schema identity across maps and sets"],
  ["collections-mutable-values", "preserve mutable dictionary and vector identities across maps and sets"],
  ["collections-dictionary-shapes", "narrow numeric and boolean dictionary aliases through shape examples"],
  ["collections-nullable-dictionaries", "preserve nullable byte dictionary shapes and identity"],
  ["collections-sequences", "preserve immutable sequence identities and narrow by element type"],
  ["collections-nullable-sequences", "preserve byte sequence identities and distinguish nullable elements"],
]) test(`native maps ${description}`, { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL(`../custom-test/${probe}/src/main.js`, import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.doesNotMatch(readFileSync(generated.manifestPath, "utf8"), /\[dependencies\]/u);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { cwd: dirname(output), encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
