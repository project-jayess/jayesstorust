import assert from "node:assert/strict";
import { test } from "node:test";
import { transpile } from "jayesstorust";

test("static inheritance rejects invalid bases and super accesses", () => {
  const read = (expression) => `
    class Base { static score = 42; }
    class Derived extends Base { static read(key) { ${expression} } }
    function main() { return Derived.read("score"); }
  `;
  for (const [source, message] of [
    ["class Derived extends Later {} class Later {}", /base class must be declared before its derived class/u],
    ["function Base() {} class Derived extends Base {}", /base class must name a Jayess class/u],
    [read("super.score = 20; return 42;"), /Cannot assign to a 'super' property/u],
    [read("super[key] = 20; return 42;"), /Cannot assign to a 'super' property/u],
    [read("return super[42];"), /Super member keys require string values/u],
    [read("return super.#score;"), /Static super requires a public member/u],
  ]) assert.throws(() => transpile(source), message);
});
