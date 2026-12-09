import assert from "node:assert/strict";
import { test } from "node:test";
import { transpile } from "jayesstorust";

test("derived constructors validate super order and field compatibility", () => {
  const source = (body) => `
    class Base { points = 0; }
    class Derived extends Base { ${body} }
    function main() { new Derived(); return 42; }
  `;
  for (const [body, message] of [
    ["constructor() { this.points = 42; super(); }", /must begin with 'super\(\.\.\.\)'/u],
    ["constructor() { super(); super(); }", /can call 'super\(\.\.\.\)' only once/u],
    ["constructor() { super(this.points); }", /before the base constructor/u],
    ['points = "changed";', /An inherited field 'points' must retain its type/u],
  ]) assert.throws(() => transpile(source(body)), message);
});
