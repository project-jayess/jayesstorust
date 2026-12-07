import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture as createFixture } from "./helpers/fixture.js";

const source = "function main() { return 2 + 5 * 8 - 4 / 2 / 2 + -(3 % 2) + +2.0e0; }";
function fixture(t, code = source) {
  return createFixture(t, code);
}

test("emits deterministic Rust with multiplication precedence and left-associative division", () => {
  const rust = transpile(source);
  assert.equal(rust, transpile("// header\n" + source));
  assert.ok(rust.includes("(5e+0_f64 * 8e+0_f64)"));
  assert.ok(rust.includes("((4e+0_f64 / 2e+0_f64) / 2e+0_f64)"));
  assert.match(rust, /jayess_main\(\) as i32[\s\S]*Ok\(status\) => std::process::exit\(status\)/u);
});

test("diagnoses malformed or unsupported Jayess with source locations", () => {
  assert.throws(
    () => transpile("function main() {\r\n  return answer;\r\n}", { filename: "entry.js" }),
    /^SyntaxError: entry\.js:2:10: Unknown binding 'answer'$/u,
  );
  assert.throws(() => transpile("function main() { return\n42; }"), /same line/u);
  assert.throws(() => transpile("function main() { return 1++2; }"), /Expected ';'/u);
  assert.throws(() => transpile("function main() { return /* unfinished"), /Unterminated block comment/u);
  assert.throws(() => transpile("function main() { return 1e900; }"), /out of range/u);
});

test("rejects invalid declarations and assignments during binding analysis", () => {
  const cases = [
    ["const a = 1; { a = 2; } return a;", /Cannot assign to const 'a'/u],
    ["var a = 1; const a = 2; return a;", /Duplicate binding 'a'/u],
    ["{ var a = 1; } return a;", /Unknown binding 'a'/u],
    ["{ a = 1; } return 0;", /Unknown binding 'a'/u],
    ["var a = a; return a;", /Cannot use 'a' before its declaration/u],
    ["var a = 1; { var b = a; var a = 2; } return a;", /Cannot use 'a' before its declaration/u],
    ["var a; return 0;", /Expected a binding initializer/u],
  ];
  for (const [body, diagnostic] of cases) {
    assert.throws(() => transpile(`function main() { ${body} }`), diagnostic);
  }
});

test("emits distinct Rust locals for shadowing and mutability only for reassigned bindings", () => {
  const rust = transpile("function main() { var n = 1; { const n = 2; } n = 42; return n; }");
  assert.match(rust, /let mut (_jayess_\d+) = 1e\+0_f64;[\s\S]*\1 = 4\.2e\+1_f64;\s*\1/u);
  assert.match(rust, /\{\s*let _jayess_1 = 2e\+0_f64;\s*\}/u);
});

test("compiles nested scopes with shadowing and outer assignment", { skip: !cargoAvailable }, async (t) => {
  const code = [
    "function main() {",
    "  var score = 1;",
    "  const type = 2;",
    "  { const type = 20; { score = score + type * 2; } }",
    "  return score + type - 1;",
    "}",
  ].join("\n");
  const { entry, output } = fixture(t, code);
  const { executablePath } = await compileFile(entry, output);
  const run = spawnSync(executablePath);
  assert.ifError(run.error);
  assert.equal(run.status, 42);
});

test("writes a Cargo project without compiling and protects an existing output", (t) => {
  const { entry, output } = fixture(t);
  const { entryPath, manifestPath } = transpileFile(entry, output);
  assert.equal(readFileSync(entryPath, "utf8"), transpile(source));
  assert.match(readFileSync(manifestPath, "utf8"), /\[package\]/u);
  assert.equal(existsSync(join(output, "target")), false);
  assert.throws(() => transpileFile(entry, output), /must be empty/u);
  assert.equal(readFileSync(entry, "utf8"), source);
});

test("invalid source leaves the output directory absent", (t) => {
  const { entry, output } = fixture(t, "function main( {");
  assert.throws(() => transpileFile(entry, output), SyntaxError);
  assert.equal(existsSync(output), false);
});

test("compiles and runs the generated native executable", { skip: !cargoAvailable }, async (t) => {
  const { entry, output } = fixture(t);
  const { executablePath } = await compileFile(entry, output);
  const run = spawnSync(executablePath);
  assert.ifError(run.error);
  assert.equal(run.status, 42);
});

test("reports missing rustc and retains the generated project", { skip: !cargoAvailable }, (t) => {
  const { entry, output } = fixture(t);
  const script = `
    import { compileFile } from "jayesstorust";
    await compileFile(process.argv[1], process.argv[2]);
  `;
  const run = spawnSync(process.execPath, ["--input-type=module", "-e", script, entry, output], {
    env: { ...process.env, RUSTC: join(output, "missing-rustc") },
    encoding: "utf8",
  });
  assert.ifError(run.error);
  assert.equal(run.status, 1);
  assert.match(run.stderr, /Native compilation needs a working Rust toolchain/u);
  assert.match(run.stderr, /missing-rustc/u);
  assert.ok(existsSync(join(output, "Cargo.toml")));
});
