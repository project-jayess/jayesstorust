import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { transpileFile } from "jayesstorust";
import { fixture } from "./helpers/fixture.js";

test("rejects a non-string scene attribute before writing Rust", (t) => {
  const { entry, output } = fixture(t, `
    import { create, setAttributes } from "jayess:canvas";
    setAttributes(create(32, 32), "tile", { width: 10 });
  `);
  assert.throws(() => transpileFile(entry, output), /Field 'width' in 'setAttributes'.*string/u);
  assert.equal(existsSync(output), false);
});
