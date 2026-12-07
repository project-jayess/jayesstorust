import assert from "node:assert/strict";
import { test } from "node:test";
import { rustExports } from "../src/modules/rust-signatures.js";

test("Rust discovery treats nested comments as whitespace around signature tokens", () => {
  const exports = rustExports(`
    const TEXT: &str = r##"/* pub fn fake() -> f64 {} */"##;
    const ESCAPED: &str = "// pub fn another_fake() -> f64 {}";
    /* Documents an API
       /* pub fn commented_out() -> f64 {} */
    */
    pub /* visible */ fn relay<'a, /* nested /* comment */ here */ 'b>(
      value: &'a /* borrow */ Cow<'b, str>, // trailing line comment
    ) -> &'a Cow<'b, str>
    where 'b: /* outlives */ 'a,
    { value }
    pub fn valid() -> f64 { 42.0 }
    /* unterminated
  `);
  assert.deepEqual(exports, {
    relay: { parameters: ["&Cow<'_,str>"], result: "&Cow<'_,str>" },
    valid: { parameters: [], result: "f64" },
  });
});
