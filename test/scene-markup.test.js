import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("compiles scene markup and escapes dynamic attribute and child values", { skip: !cargoAvailable }, async (t) => {
  const { entry, output } = fixture(t, `import { print } from "jayess:console";
    function main() {
      const value = 'A & < "';
      print((<scene w={1}><text font-family={value}>{value}</text><pixel/></scene>));
      return 42;
    }`);
  const { executablePath } = await compileFile(entry, output);
  const program = spawnSync(executablePath, [], { encoding: "utf8" });
  assert.ifError(program.error);
  assert.equal(program.status, 42);
  assert.equal(program.stdout.trim(), '<scene w="1"><text font-family="A &amp; &lt; &quot;">A &amp; &lt; &quot;</text><pixel/></scene>');
});

test("composes typed markup while escaping plain strings", { skip: !cargoAvailable }, async (t) => {
  const { entry, output } = fixture(t, `import { print } from "jayess:console";
    function Panel({ title }) { return <text>{title}</text>; }
    function optional(show) { return show ? <pixel/> : null; }
    function main() {
      const plain = "<pixel/>";
      print(<scene><Panel title="A & B"/>{optional(true)}{optional(false)}{plain}</scene>);
      return 42;
    }`);
  const { executablePath } = await compileFile(entry, output);
  const result = spawnSync(executablePath, [], { encoding: "utf8" });
  assert.ifError(result.error);
  assert.equal(result.status, 42);
  assert.equal(result.stdout.trim(), "<scene><text>A &amp; B</text><pixel/>&lt;pixel/&gt;</scene>");
});

test("reports malformed tags and rejects aggregate interpolations", () => {
  assert.throws(() => transpile("const s = <scene><text></scene>;"), /Expected closing tag '<\/text>'/u);
  assert.throws(() => transpile('const s = <scene w="1" w="2"/>;'), /Duplicate markup attribute/u);
  assert.throws(() => transpile("const s = <scene>{[1]}</scene>;"), /Markup expressions require/u);
  assert.throws(() => transpile("const s = <scene name={<pixel/>}/>;"), /cannot be used as an XML attribute/u);
  assert.throws(() => transpile('function Panel(props) { return "<pixel/>"; } const s = <Panel/>;'), /components must return markup/u);
  assert.doesNotThrow(() => transpile("const smaller = (1 < 2);"));
});
