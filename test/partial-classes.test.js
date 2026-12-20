import assert from "node:assert/strict";
import { test } from "node:test";
import { transpile } from "jayesstorust";

test("class parts share a lexical private scope and keep partial available as a function", () => {
  const source = `
    partial(class Counter { #total = 40; });
    function partial(increase = 2) { return increase; }
    partial /* fragment */ (class Counter {
      read() { return this.#total + partial(2); }
    });
    function main() { const counter = new Counter(); return counter.read(); }
  `;
  const rust = transpile(source);
  assert.match(rust, /fn main\(\)/u);
  assert.equal(rust, transpile(source));
});

test("partial classes report conflicts at the contributing declaration", () => {
  for (const [source, diagnostic] of [
    ["partial(class Counter { read() {} });\npartial(class Counter { read() {} });", /:2:\d+: Duplicate class member 'read'/u],
    ["partial(class Counter { constructor() {} });\npartial(class Counter { constructor() {} });", /:2:\d+: Duplicate class member 'constructor'/u],
    ["partial(class Counter extends Old {});\npartial(class Counter extends New {});", /:2:\d+: Conflicting base classes for partial class 'Counter'/u],
    ["partial(class { read() {} });", /Expected an identifier/u],
  ]) {
    assert.throws(() => transpile(source), diagnostic);
  }
});

test("a base declared in a later part applies to the whole class", () => {
  const source = `class Base { read() { return 42; } }
    partial(class Test{ constructor() { super(); } });
    partial(class Test extends Base {});
    function main() { const test = new Test(); return test.read(); }`;
  assert.match(transpile(source), /fn main\(\)/u);
});
