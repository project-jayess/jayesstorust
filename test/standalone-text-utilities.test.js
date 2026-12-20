import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("the standalone compiler emits and builds shared text and compression utilities", { skip: !cargoAvailable }, async (t) => {
  const { output } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  for (const name of ["html", "html-sanitize", "markdown", "terminal", "json-log", "compress"]) {
    const entry = fileURLToPath(new URL(`../custom-test/${name}/src/main.js`, import.meta.url));
    const rust = join(work, `${name}-rust`);
    const program = buildStandaloneProbe(compiler, entry, rust, join(work, `${name}-native`));
    assert.doesNotMatch(readFileSync(join(rust, "Cargo.toml"), "utf8"), /\[dependencies\]/u);
    if (name === "json-log") {
      const run = spawnSync(program, [], { encoding: "utf8", timeout: 10000 });
      assert.ifError(run.error);
      assert.equal(run.status, 42, run.stderr);
      assert.deepEqual(run.stdout.trim().split(/\r?\n/u), ["[debug] starting", "[info] ready", "[custom] done", "42"]);
      assert.deepEqual(run.stderr.trim().split(/\r?\n/u), ["[warn] warning", "[error] failure", "[warn] explicit"]);
    } else if (name === "terminal") {
      for (const [mode, lines] of [["configured", "24"], ["invalid", "0"]]) {
        const env = { ...process.env, COLUMNS: "80", LINES: lines, JAYESS_TERMINAL_PROBE: mode };
        assert.equal(runStandalone(program, [], 42, env), "42");
      }
    } else {
      assert.equal(runStandalone(program, [], 42), "42");
    }
  }

  const emptyPath = join(work, "empty-path");
  mkdirSync(emptyPath);
  const pathKey = Object.keys(process.env).find((key) => key.toUpperCase() === "PATH") ?? "PATH";
  const source = `
    import { escapeText } from "jayess:html";
    import { toSafeHtml } from "jayess:markdown";
    function main() { return toSafeHtml(escapeText("<sample>")); }`;
  const args = ["--transpile-source", source];
  const env = { ...process.env, [pathKey]: emptyPath };
  const rust = runStandalone(compiler, args, 0, env);
  assert.equal(rust, runStandalone(compiler, args, 0, env));
  assert.equal(Array.from(rust.matchAll(/fn html_escape\(/gu)).length, 1);
  assert.doesNotMatch(rust, /fn terminal_style\(/u);
});
