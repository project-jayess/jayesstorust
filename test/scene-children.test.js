import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("nested components compose conditional and repeated children in a Skia scene", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/scene-children/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const emitted = join(dirname(output), "source-only");
  const generated = transpileFile(entry, emitted);
  assert.equal(existsSync(join(emitted, "target")), false);
  const built = await compileFile(entry, output);
  assert.deepEqual(readFileSync(generated.entryPath), readFileSync(built.entryPath));
  const program = spawnSync(built.executablePath, [], { cwd: output, encoding: "utf8", timeout: 10000 });
  assert.ifError(program.error);
  assert.equal(program.status, 42, program.stderr);
  assert.ok(existsSync(join(output, "children.png")));
});

test("component attributes and children evaluate once across generator suspension", { skip: !cargoAvailable }, async (t) => {
  const { entry, output } = fixture(t, `
    import { next, completion } from "jayess:iterator";
    import { print } from "jayess:console";
    function mark(state, step) { state.trace = state.trace * 10 + step; return step; }
    function Panel({ prefix, children }) { return <group>{prefix}{children}</group>; }
    function* build(state) {
      return <scene>{mark(state, 1)}<Panel prefix={mark(state, 2)}>
        <Panel prefix={mark(state, 3)}>{(yield mark(state, 4)) ?? mark(state, 5)}</Panel>
      </Panel>{mark(state, 6)}</scene>;
    }
    function main() {
      const state = { trace: 0 };
      const cursor = build(state);
      if (next(cursor).value !== 4 || state.trace !== 1234) { return 1; }
      if (!next(cursor).done || state.trace !== 123456) { return 2; }
      print(completion(cursor, <empty/>).value);
      return 42;
    }
  `);
  const built = await compileFile(entry, output);
  const program = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(program.error);
  assert.equal(program.status, 42, program.stderr);
  assert.match(program.stdout, /<scene>1<group>2\s*<group>35<\/group>\s*<\/group>6<\/scene>/u);
});

test("nested JSX children have a single source and collections must contain markup", () => {
  assert.throws(() => transpile('const scene = <Panel children={null}><text/></Panel>;'), /nested component children/u);
  assert.throws(() => transpile("const scene = <text>{[<text/>, 1]}</text>;"), /Markup expressions require/u);
});
