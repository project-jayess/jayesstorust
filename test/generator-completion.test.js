import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

for (const [probe, description] of [
  ["generator-completion", "is retained after exhaustion and follows finally replacement"],
  ["generator-buffer-completion", "preserves buffer identity across yielding cleanup"],
  ["generator-aggregate-completion", "preserves fixed aggregate identity and checks the requested shape"],
  ["generator-container-completion", "preserves dynamic container and sequence identity"],
  ["generator-handle-completion", "preserves map, set, and JSON handle identity"],
  ["generator-callable-completion", "preserves safe callable identity and captures"],
  ["generator-native-completion", "retains cycle-safe native handles and nested handle fields"],
  ["generator-skia-completion", "preserves raster surface and scene identity through yielding cleanup"],
  ["generator-font-completion", "preserves font handle identity through yielding cleanup"],
  ["generator-worker-completion", "preserves channel and worker handle identity through yielding cleanup"],
  ["generator-listener-completion", "preserves scheduled TCP listener identity and dispatch through yielding cleanup"],
  ["generator-http-completion", "preserves HTTP server identity and dispatch through yielding cleanup"],
  ["generator-http-reply-completion", "preserves an HTTP reply and sends it after yielding cleanup"],
  ["generator-event-completion", "preserves typed event emitters across yielding cleanup"],
  ["generator-completion-union", "filters mixed and nullable returns through typed examples"],
]) test(`generator completion ${description}`, { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL(`../custom-test/${probe}/src/main.js`, import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});

test("completion rejects a callable example that captures an iterator", () => {
  assert.throws(() => transpile(`
    import { completion, next } from "jayess:iterator";
    function* values() { yield 42; }
    function main() {
      const iterator = values();
      const callback = () => next(iterator);
      completion(iterator, callback);
      return 0;
    }
  `), /callable with safe captures/u);
});

test("completion rejects a shape that could retain a generator handle", () => {
  assert.throws(() => transpile(`
    import { completion } from "jayess:iterator";
    function* values() { yield 42; }
    function main() {
      const iterator = values();
      completion(iterator, { nested: iterator });
      return 0;
    }
  `), /completion requires a supported container or native handle/u);
});
