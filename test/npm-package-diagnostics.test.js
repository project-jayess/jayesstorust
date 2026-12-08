import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { transpileFile } from "jayesstorust";
import { fixture } from "./helpers/fixture.js";

test("package failures identify the selected entry and preserve source locations", async (t) => {
  for (const [label, exports, message] of [
    ["package missing", undefined, /entry\.js:1:\d+: .*package 'probe' is not installed/u],
    ["entry missing", "./absent.jayess", /has no usable Jayess source.*source '\.\/absent\.jayess' was not found/u],
    ["artifact selected", "./main.wasm", /unsupported source extension in '\.\/main\.wasm'/u],
    ["source fails to parse", ["./broken.jayess", "./index.jayess"], /broken\.jayess:1:/u],
    ["entry outside package", "./../outside.jayess", /entry escapes the package directory/u],
  ]) {
    await t.test(label, (subtest) => {
      const { entry, output, write } = fixture(subtest, 'import "probe";');
      if (exports !== undefined) {
        write("node_modules/probe/package.json", JSON.stringify({ exports }));
        write("node_modules/probe/broken.jayess", "function");
        write("node_modules/probe/index.jayess", "function answer() { return 42; }");
      }
      assert.throws(() => transpileFile(entry, output), { name: "SyntaxError", message });
      assert.equal(existsSync(output), false);
    });
  }
});
